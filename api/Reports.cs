using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Buffers.Binary;

public record Submission(Guid Id, string Title, string Description, string Path, string Device, string Errors, byte[] Image);
public record Stage(string Status);
public static class Reports
{
    static bool Png(byte[]? b)
    {
        if (b is not { Length: >= 57 and <= 4194304 } || !b.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })
           || !b.AsSpan(12, 4).SequenceEqual("IHDR"u8) || !b.AsSpan(b.Length - 8, 4).SequenceEqual("IEND"u8)) return false;
        var w = BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(16));
        var h = BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(20));
        return w > 0 && h > 0 && (ulong)w * h <= 8000000;
    }
    public static void MapReports(this WebApplication app)
    {
        app.MapPost("/api/collect/{id:guid}", async (Guid id, Submission s, HttpContext ctx, Store db) =>
        {
            var p = await db.Projects.Where(x => x.Id == id).Select(x => new { x.OwnerId, x.Origin }).SingleOrDefaultAsync();
            if (p == null) return Results.NotFound();
            var demo = p.Origin == "demo";
            if (demo ? ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) != p.OwnerId.ToString() || ctx.Request.Headers["X-BugLens"] != "1"
               : ctx.Request.Headers.Origin.ToString() != p.Origin) return Results.Forbid();
            if (s.Id == Guid.Empty || s.Title?.Trim() is not { Length: > 0 and <= 120 } || s.Description is not { Length: <= 2000 } ||
              s.Device is not { Length: <= 180 } || s.Path is not { Length: <= 512 } || !s.Path.StartsWith('/') ||
              s.Errors is not { Length: <= 500 } || !Png(s.Image))
                return Results.BadRequest(new { error = "Check the title, details and PNG size (4 MB max)." });
            if (await db.Reports.AnyAsync(x => x.Id == s.Id && x.ProjectId == id)) return Results.Ok(new { s.Id });
            if (await db.Reports.CountAsync(x => x.ProjectId == id) >= (demo ? 10 : 500)) return Results.Problem(statusCode: 409, title: "Project report limit reached");
            db.Reports.Add(new Report
            {
                ProjectId = id,
                Id = s.Id,
                Title = s.Title.Trim(),
                Description = s.Description.Trim(),
                Device = s.Device,
                Path = s.Path.Split('?', '#')[0],
                Errors = s.Errors,
                Image = s.Image
            });
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Results.Conflict(); }
            return Results.Ok(new { s.Id });
        }).RequireCors("collect").RequireRateLimiting("ingest");
        var api = app.MapGroup("/api").RequireAuthorization();
        api.MapGet("/projects/{id:guid}/reports", async (Guid id, ClaimsPrincipal user, Store db) =>
        {
            if (!await db.Mine(user).AnyAsync(p => p.Id == id)) return Results.NotFound();
            var rows = await db.Reports.AsNoTracking().Where(x => x.ProjectId == id).OrderByDescending(x => x.Created)
              .Select(x => new { x.Id, x.Created, x.Title, x.Status, x.Delivery, x.IssueUrl, x.Path }).ToListAsync();
            return Results.Ok(rows);
        });
        api.MapGet("/reports/{id:guid}", async (Guid id, ClaimsPrincipal user, Store db) =>
        {
            var row = await db.Inbox(user).Where(x => x.Id == id).Select(x => new { x.Id, x.Description, x.Errors, x.Device }).SingleOrDefaultAsync();
            return row == null ? Results.NotFound() : Results.Ok(row);
        });
        api.MapGet("/reports/{id:guid}/image", async (Guid id, ClaimsPrincipal user, Store db) =>
        {
            var image = await db.Inbox(user).Where(x => x.Id == id).Select(x => x.Image).SingleOrDefaultAsync();
            return image == null ? Results.NotFound() : Results.File(image, "image/png");
        });
        api.MapPatch("/reports/{id:guid}", async (Guid id, Stage s, ClaimsPrincipal user, Store db) =>
        {
            if (s.Status is not ("Open" or "In progress" or "Resolved")) return Results.BadRequest();
            return await db.Inbox(user).Where(x => x.Id == id).ExecuteUpdateAsync(x => x.SetProperty(r => r.Status, s.Status)) == 1 ?
              Results.NoContent() : Results.NotFound();
        });
    }
}
