using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders().AddSimpleConsole();
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Warning);
var config = builder.Configuration;
var storage = Directory.CreateDirectory(config["Storage"] ?? Path.Combine(builder.Environment.ContentRootPath, "storage"));
var sql = config.GetConnectionString("BugLens");
builder.Services.AddDbContext<Store>(o =>
{
    if (string.IsNullOrWhiteSpace(sql))
        o.UseSqlite(new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder { DataSource = Path.Combine(storage.FullName, "buglens.db") }.ToString());
    else o.UseSqlServer(sql);
});
builder.Services.AddDataProtection().SetApplicationName("BugLens").PersistKeysToFileSystem(storage.CreateSubdirectory("keys"));
builder.Services.AddAuthentication("BugLens").AddCookie("BugLens", o =>
{
    o.Cookie.Name = "BL.session";
    o.Cookie.SameSite = SameSiteMode.Lax;
    o.Cookie.HttpOnly = true;
    o.Cookie.SecurePolicy = config.GetValue<bool>("SecureCookies") ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;
    o.ExpireTimeSpan = TimeSpan.FromHours(8);
    o.SlidingExpiration = false;
    o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.AddAuthorization();
builder.Services.AddCors(o => o.AddPolicy("collect", p => p.AllowAnyOrigin().WithMethods("POST").WithHeaders("Content-Type")));
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    foreach (var (name, max) in new[] { ("sign", 20), ("ingest", 50) })
        o.AddPolicy(name, ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "local",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = max, Window = TimeSpan.FromMinutes(1) }));
});
builder.Services.AddHttpClient("github", client =>
{
    client.BaseAddress = new Uri("https://api.github.com/");
    if (builder.Environment.IsDevelopment() && Uri.TryCreate(config["MockGitHub"], UriKind.Absolute, out var mock) && mock.IsLoopback)
        client.BaseAddress = mock;
    client.Timeout = TimeSpan.FromSeconds(15);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("BugLens/1.0");
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddScoped<GitHub>();
builder.Services.AddHostedService<DeliveryWorker>();
builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 6000000);
var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Store>();
    if (args.Contains("--schema")) { Console.WriteLine(db.Database.GenerateCreateScript()); return; }
    await db.Database.EnsureCreatedAsync();
}
app.UseExceptionHandler(branch => branch.Run(async ctx =>
{
    ctx.Response.StatusCode = 500;
    await ctx.Response.WriteAsJsonAsync(new { error = "The request failed. Try again." });
}));
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
    ctx.Response.Headers["X-Frame-Options"] = "DENY";
    if (ctx.Request.Path.StartsWithSegments("/api"))
    {
        ctx.Response.Headers.CacheControl = "no-store";
        if (!HttpMethods.IsGet(ctx.Request.Method) && !HttpMethods.IsOptions(ctx.Request.Method) &&
           !ctx.Request.Path.StartsWithSegments("/api/collect") && ctx.Request.Headers["X-BugLens"] != "1")
        {
            ctx.Response.StatusCode = 403; return;
        }
    }
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        if (ctx.Context.Request.Path is var path && (path == "/widget.js" || path == "/renderer.js"))
            ctx.Context.Response.Headers.AccessControlAllowOrigin = "*";
    }
});
app.UseRouting();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapAccounts();
app.MapReports();
app.MapGitHub();
app.Run();

