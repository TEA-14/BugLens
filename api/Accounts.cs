using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

public record Login(string Email, string Password);
public record NewProject(string Name, string Origin);
public static class Accounts
{
    public static void MapAccounts(this WebApplication app)
    {
        var demoOnly = app.Configuration.GetValue<bool>("DemoOnly");
        var auth = app.MapGroup("/api").RequireRateLimiting("sign");
        auth.MapPost("/demo", async (HttpContext ctx, Store db) =>
        {
            if (ctx.User.Identity!.IsAuthenticated) return Results.Conflict();
            var user = new Developer { Email = Guid.NewGuid() + "@demo.invalid", Expires = DateTimeOffset.UtcNow.AddHours(2).ToUnixTimeMilliseconds() };
            db.Projects.Add(new Project { Owner = user, Name = "Fieldfolk demo", Origin = "demo" });
            await db.SaveChangesAsync();
            return await Sign(ctx, user);
        });
        auth.MapPost("/register", async (Login input, Store db, HttpContext ctx) =>
        {
            if (demoOnly) return Results.Forbid();
            var email = input.Email?.Trim().ToLowerInvariant();
            if (email is not { Length: > 3 and <= 254 } || !new EmailAddressAttribute().IsValid(email) || email.EndsWith(".invalid") || input.Password is not { Length: >= 10 and <= 128 })
                return Results.BadRequest(new { error = "Enter a valid email and a password of 10–128 characters." });
            var user = new Developer { Email = email };
            user.Password = new PasswordHasher<Developer>().HashPassword(user, input.Password);
            db.Users.Add(user);
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Results.Conflict(new { error = "Could not create account. Try signing in." }); }
            return await Sign(ctx, user);
        });
        auth.MapPost("/login", async (Login input, Store db, HttpContext ctx) =>
        {
            if (demoOnly) return Results.Forbid();
            var email = input.Email?.Trim().ToLowerInvariant();
            var user = await db.Users.FirstOrDefaultAsync(x => x.Email == email && x.Expires == null);
            if (user == null || input.Password is not { Length: >= 1 and <= 128 } || new PasswordHasher<Developer>().VerifyHashedPassword(user, user.Password, input.Password) == PasswordVerificationResult.Failed)
                return Results.Json(new { error = "Incorrect email or password." }, statusCode: 401);
            return await Sign(ctx, user);
        });
        app.MapPost("/api/logout", async (HttpContext ctx, Store db) =>
        {
            if (ctx.User.HasClaim("demo", "yes"))
            {
                var id = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
                await db.Users.Where(x => x.Id == id && x.Expires != null).ExecuteDeleteAsync();
            }
            await ctx.SignOutAsync("BugLens");
            return Results.NoContent();
        }).RequireAuthorization();
        app.MapGet("/api/me", async (ClaimsPrincipal user, Store db) =>
        {
            if (user.Identity?.IsAuthenticated != true) return Results.Ok(new { demoOnly });
            var projects = await db.Mine(user).OrderBy(x => x.Name).Select(x => new { x.Id, x.Name, x.Origin, x.Repo }).ToArrayAsync();
            return Results.Ok(new { demoOnly, email = user.Identity.Name, demo = user.HasClaim("demo", "yes"), projects });
        });
        app.MapPost("/api/projects", async (NewProject input, Store db, ClaimsPrincipal user) =>
        {
            if (user.HasClaim("demo", "yes")) return Results.Forbid();
            if (input.Name?.Trim() is not { Length: >= 1 and <= 60 } || input.Origin?.Length > 400 || !Uri.TryCreate(input.Origin, UriKind.Absolute, out var uri)
              || (uri.Scheme != "https" && !(uri.Scheme == "http" && uri.IsLoopback)) || uri.UserInfo != "" || uri.PathAndQuery != "/" || uri.Fragment != "")
                return Results.BadRequest(new { error = "Enter a project name and an HTTPS origin or local development URL without a path." });
            var project = new Project { Name = input.Name.Trim(), Origin = uri.GetLeftPart(UriPartial.Authority), OwnerId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!) };
            db.Projects.Add(project);
            await db.SaveChangesAsync();
            return Results.Ok(new { project.Id });
        }).RequireAuthorization();
        app.MapDelete("/api/projects/{id:guid}", async (Guid id, Store db, ClaimsPrincipal user) =>
        {
            if (user.HasClaim("demo", "yes")) return Results.Forbid();
            return await db.Mine(user).Where(x => x.Id == id).ExecuteDeleteAsync() == 1 ? Results.NoContent() : Results.NotFound();
        }).RequireAuthorization();
    }
    static async Task<IResult> Sign(HttpContext ctx, Developer user)
    {
        var identity = new ClaimsIdentity("BugLens");
        identity.AddClaim(new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()));
        identity.AddClaim(new Claim(ClaimTypes.Name, user.Expires == null ? user.Email : "Guest"));
        if (user.Expires != null) identity.AddClaim(new Claim("demo", "yes"));
        await ctx.SignInAsync("BugLens", new ClaimsPrincipal(identity), new AuthenticationProperties { ExpiresUtc = DateTimeOffset.UtcNow.AddHours(user.Expires == null ? 8 : 2) });
        return Results.Ok();
    }
}
