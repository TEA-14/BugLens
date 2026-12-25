using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;

public record Connection(string Repo, string Token);

public static class GitHubRoutes
{
    public static void MapGitHub(this WebApplication app)
    {
        var api = app.MapGroup("/api").RequireAuthorization();
        api.MapPut("/projects/{id:guid}/github", async (Guid id, Connection c, Store db, ClaimsPrincipal user, GitHub github) =>
        {
            var p = await db.Mine(user).SingleOrDefaultAsync(x => x.Id == id);
            if (p == null) return Results.NotFound();
            if (p.Origin == "demo") return Results.Forbid();
            if (await db.Reports.AnyAsync(x => x.ProjectId == id && (x.Delivery == "Sending" || x.Delivery == "Queued"))) return Results.Conflict(new { error = "Wait for pending deliveries." });
            if (c.Repo == "") { p.Repo = null; p.Secret = null; }
            else if (c.Repo is not { Length: > 2 and < 144 } || !Regex.IsMatch(c.Repo, @"\A[a-zA-Z0-9-]{1,39}/[a-zA-Z0-9_][a-zA-Z0-9._-]{0,99}\z")
             || c.Token is not { Length: >= 10 and <= 512 } || !Regex.IsMatch(c.Token, @"\A[a-zA-Z0-9_]+\z") || !await github.Connect(p, c))
                return Results.BadRequest(new { error = "Check repository, token, write access and whether issues are enabled." });
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
        api.MapPost("/reports/{id:guid}/github", async (Guid id, Store db, ClaimsPrincipal user) =>
        {
            var changed = await db.Inbox(user).Where(x => x.Id == id && x.Project.Secret != null && (x.Delivery == "None" || x.Delivery == "Failed"))
                .ExecuteUpdateAsync(s => s.SetProperty(x => x.Delivery, "Queued").SetProperty(x => x.Attempts, 0).SetProperty(x => x.Due, 0L));
            return changed == 1 ? Results.Accepted() : Results.Conflict(new { error = "Already queued or repository missing." });
        });
    }
}

public sealed class GitHub(IHttpClientFactory clients, IDataProtectionProvider provider)
{
    IDataProtector Protector(Guid id) => provider.CreateProtector("GitHub.v1", id.ToString());
    HttpClient Client(string token)
    {
        var client = clients.CreateClient("github");
        client.DefaultRequestHeaders.Authorization = new("Bearer", token);
        return client;
    }
    public async Task<bool> Connect(Project p, Connection c)
    {
        using var client = Client(c.Token);
        using var result = await client.GetAsync("repos/" + c.Repo);
        if (!result.IsSuccessStatusCode) return false;
        var info = await result.Content.ReadFromJsonAsync<JsonElement>();
        if (!info.GetProperty("has_issues").GetBoolean() || info.GetProperty("archived").GetBoolean()
            || !info.TryGetProperty("permissions", out var rights) || !rights.GetProperty("push").GetBoolean()) return false;
        p.Secret = Protector(p.Id).Protect(c.Token);
        p.Repo = c.Repo;
        return true;
    }
    // Quote visitor input as literal code. Keep screenshots and error diagnostics private.
    public async Task<(string State, string? Url)> Send(Project p, Report report, CancellationToken ct)
    {
        using var client = Client(Protector(p.Id).Unprotect(p.Secret!));
        var marker = "<!-- buglens:" + report.Id + " -->";
        var notes = string.Join("\n", new[] { report.Description, report.Path, report.Device }).Replace("\r", "").Replace("@", "＠");
        var body = "BugLens report " + report.Id + "\n\n    " + notes.Replace("\n", "\n    ") + "\n\n" + marker;
        var title = Regex.Replace(report.Title, @"[\r\n]+", " ").Replace("@", "＠");
        using var response = await client.PostAsJsonAsync("repos/" + p.Repo + "/issues", new { title, body }, ct);
        if ((int)response.StatusCode == 429) return ("Retry", null);
        if ((int)response.StatusCode != 201) return ((int)response.StatusCode >= 500 ? "Check" : "Failed", null);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        return ("Sent", "https://github.com/" + p.Repo + "/issues/" + json.GetProperty("number").GetInt32());
    }
}
