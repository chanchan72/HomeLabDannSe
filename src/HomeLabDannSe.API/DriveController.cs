using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HomeLabDannSe.API;

public sealed class DriveConfiguration
{
    internal DriveOptions? Options { get; }
    public bool Demo { get; }

    public DriveConfiguration(IConfiguration config, IWebHostEnvironment environment)
    {
        var section = config.GetSection("Drive");
        Demo = section.GetValue<bool>("Demo");
        var id = section["ClientId"];
        var secret = section["ClientSecret"];
        var redirect = section["RedirectUri"];
        if (Demo && !environment.IsDevelopment())
            throw new InvalidOperationException("La demostración de Drive solo está disponible en Development.");
        if (new[] { id, secret, redirect }.All(string.IsNullOrWhiteSpace))
            return;
        if (Demo || string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(secret) ||
            !Uri.TryCreate(redirect, UriKind.Absolute, out var uri) ||
            !(uri.Scheme == Uri.UriSchemeHttps || (environment.IsDevelopment() && uri.IsLoopback && uri.Scheme == Uri.UriSchemeHttp)) ||
            uri.UserInfo.Length > 0 || uri.AbsolutePath != "/documentos" || uri.Query.Length > 0 || uri.Fragment.Length > 0)
            throw new InvalidOperationException("Revisa la configuración OAuth de Drive y el destino /documentos.");
        Options = new DriveOptions(id, secret, uri);
    }
}

public sealed record DriveCallback(
    [Required, StringLength(4096)] string Code,
    [Required, StringLength(43, MinimumLength = 43)] string State);

[ApiController]
[Authorize]
[EnableRateLimiting("drive")]
[Route("api/documents/drive")]
public sealed class DriveController(DriveConfiguration configuration, DriveConnections connections, DriveClient client) : ControllerBase
{
    private static readonly (string Parent, DriveItem Item)[] DemoItems =
    [
        ("root", new("demo-guides", "Guías de ejemplo", DriveClient.FolderMimeType, null, null)),
        ("root", new("demo-projects", "Proyectos de ejemplo", DriveClient.FolderMimeType, null, null)),
        ("root", new("demo-welcome", "Bienvenida de ejemplo.pdf", "application/pdf", null, null)),
        ("demo-guides", new("demo-guide", "Guía de organización.pdf", "application/pdf", null, null)),
    ];

    private string Session => User.FindFirst("sid")!.Value;

    [HttpGet("status")]
    public IActionResult Status() => Ok(new
    {
        mode = configuration.Demo ? "demo" : configuration.Options is null ? "unconfigured" : "google",
        connected = configuration.Demo || connections.Token(Session) is not null,
    });

    [HttpPost("authorize")]
    public IActionResult Begin()
    {
        if (configuration.Options is not { } options)
            return Problem("Google Drive todavía no está configurado.", statusCode: 503);
        var pending = connections.Begin(Session);
        return Ok(new { url = DriveClient.AuthorizeUrl(options, pending.State, pending.Challenge) });
    }

    [HttpPost("complete")]
    public async Task<IActionResult> Complete(DriveCallback request, CancellationToken ct)
    {
        if (configuration.Options is not { } options)
            return Problem("Google Drive todavía no está configurado.", statusCode: 503);
        var pending = connections.Take(Session, request.State);
        if (pending is null)
            return Problem("La autorización venció. Vuelve a conectar Google Drive.", statusCode: 400);

        try
        {
            var token = await client.ExchangeAsync(options, request.Code, pending.Verifier, ct);
            if (token is null || string.IsNullOrWhiteSpace(token.AccessToken) || token.ExpiresIn <= 0 ||
                token.Scope?.Split(' ', StringSplitOptions.RemoveEmptyEntries).Contains(DriveClient.Scope, StringComparer.Ordinal) != true ||
                !connections.Connect(Session, pending, token))
                return Problem("Google no concedió el acceso solicitado. Vuelve a conectar tu cuenta.", statusCode: 400);
            return NoContent();
        }
        catch (Exception error) when (ProviderUnavailable(error, ct))
        {
            return Problem("Google Drive no está disponible en este momento.", statusCode: 502);
        }
    }

    [HttpDelete("connection")]
    public IActionResult Disconnect()
    {
        connections.Disconnect(Session);
        return NoContent();
    }

    [HttpGet("files")]
    public async Task<ActionResult<DrivePage>> List(
        [RegularExpression("^[A-Za-z0-9_-]{1,150}$")] string folder = "root",
        [StringLength(120)] string? search = null, [StringLength(2048)] string? page = null,
        CancellationToken ct = default)
    {
        search = search?.Trim();
        if (configuration.Demo)
            return new DrivePage(DemoItems.Where(entry => entry.Parent == folder &&
                (string.IsNullOrEmpty(search) || entry.Item.Name.StartsWith(search, StringComparison.OrdinalIgnoreCase)))
                .Select(entry => entry.Item).ToArray());

        if (connections.Token(Session) is not { } token)
            return Problem("Conecta tu cuenta de Google Drive para ver los archivos.", statusCode: 409);
        try
        {
            return await client.ListAsync(token, folder, search, page, ct);
        }
        catch (HttpRequestException error) when (error.StatusCode == HttpStatusCode.Unauthorized)
        {
            connections.ForgetToken(Session, token);
            return Problem("La autorización de Google Drive terminó. Conecta tu cuenta de nuevo.", statusCode: 409);
        }
        catch (Exception error) when (ProviderUnavailable(error, ct))
        {
            return Problem("No se pudo consultar Google Drive. Intenta de nuevo.", statusCode: 502);
        }
    }

    private static bool ProviderUnavailable(Exception error, CancellationToken ct) =>
        error is HttpRequestException or JsonException || (error is OperationCanceledException && !ct.IsCancellationRequested);
}
