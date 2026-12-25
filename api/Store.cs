using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;

public class Developer
{
    public Guid Id { get; set; } = Guid.NewGuid();
    [MaxLength(254)] public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public long? Expires { get; set; }
}
public class Project
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public Developer Owner { get; set; } = null!;
    public string Name { get; set; } = "";
    public string Origin { get; set; } = "";
    public string? Repo { get; set; }
    public string? Secret { get; set; }
}
public class Report
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public Project Project { get; set; } = null!;
    public long Created { get; set; } = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Path { get; set; } = "";
    public string Device { get; set; } = "";
    public string Errors { get; set; } = "";
    public byte[] Image { get; set; } = [];
    [MaxLength(20)] public string Status { get; set; } = "Open";
    // Durable outbox. A report has at most one GitHub delivery.
    [MaxLength(20)] public string Delivery { get; set; } = "None";
    public long Due { get; set; }
    public int Attempts { get; set; }
    public string? IssueUrl { get; set; }
}
public sealed class Store(DbContextOptions<Store> options) : DbContext(options)
{
    public DbSet<Developer> Users => Set<Developer>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Report> Reports => Set<Report>();
    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Developer>().HasIndex(x => x.Email).IsUnique();
        model.Entity<Developer>().HasIndex(x => x.Expires);
        model.Entity<Report>().HasIndex(x => new { x.ProjectId, x.Created });
        model.Entity<Report>().HasIndex(x => new { x.Delivery, x.Due });
    }
    public IQueryable<Project> Mine(ClaimsPrincipal user)
    {
        var owner = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return Projects.Where(p => p.OwnerId == owner);
    }
    public IQueryable<Report> Inbox(ClaimsPrincipal user)
    {
        var projects = Mine(user);
        return Reports.Where(r => projects.Any(p => p.Id == r.ProjectId));
    }
}

