using Microsoft.EntityFrameworkCore;

public sealed class DeliveryWorker(IServiceScopeFactory scopes, ILogger<DeliveryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var cleanup = 0L;
        while (!ct.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<Store>();
                var now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                if (now >= cleanup)
                {
                    await db.Users.Where(u => u.Expires < now).ExecuteDeleteAsync(ct);
                    // On a lost response or restart, avoid blindly replaying a possible success.
                    await db.Reports.Where(x => x.Delivery == "Sending" && x.Due < now)
                        .ExecuteUpdateAsync(s => s.SetProperty(x => x.Delivery, "Check"), ct);
                    cleanup = now + 60000;
                }
                var pending = db.Reports.Where(x => x.Delivery == "Queued" && x.Due <= now);
                var id = await pending.OrderBy(x => x.Due).Select(x => x.Id).FirstOrDefaultAsync(ct);
                if (id != Guid.Empty && await pending.Where(x => x.Id == id).ExecuteUpdateAsync(s => s
                    .SetProperty(x => x.Delivery, "Sending").SetProperty(x => x.Due, now + 90000).SetProperty(x => x.Attempts, x => x.Attempts + 1), ct) == 1)
                {
                    var job = await db.Reports.Where(x => x.Id == id).Select(x => new { x.Project, x.Title, x.Description, x.Path, x.Device, x.Attempts }).SingleOrDefaultAsync(ct);
                    if (job == null) continue;
                    (string state, string? url) = ("Check", null);
                    try
                    {
                        var report = new Report { Id = id, Title = job.Title, Description = job.Description, Device = job.Device, Path = job.Path };
                        (state, url) = await scope.ServiceProvider.GetRequiredService<GitHub>().Send(job.Project, report, ct);
                    }
                    catch (Exception ex) when (!ct.IsCancellationRequested) { logger.LogWarning("Delivery needs review for {Id} ({Kind})", id, ex.GetType().Name); }
                    if (state == "Retry") state = job.Attempts < 3 ? "Queued" : "Failed";
                    await db.Reports.Where(x => x.Id == id).ExecuteUpdateAsync(s => s.SetProperty(x => x.Delivery, state)
                        .SetProperty(x => x.IssueUrl, url).SetProperty(x => x.Due, now + 60000 * job.Attempts), ct);
                }
            }
            catch (Exception ex) when (!ct.IsCancellationRequested) { logger.LogError("Queue iteration failed ({Kind})", ex.GetType().Name); }
            await Task.Delay(2000, ct);
        }
    }
}
