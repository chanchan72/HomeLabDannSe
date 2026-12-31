using System.Net;
using System.Net.Mail;

namespace HomeLabDannSe.API;

public sealed class RecoveryMail(IConfiguration config, IWebHostEnvironment environment, ILogger<RecoveryMail> logger)
{
    public async Task DeliverAsync(string address, string id, string token, CancellationToken ct)
    {
        var pickup = environment.IsDevelopment() ? config["Recovery:PickupDirectory"] : null;
        var host = config["Recovery:Smtp:Host"];
        if (string.IsNullOrWhiteSpace(pickup) && string.IsNullOrWhiteSpace(host))
            return;

        var frontend = config["Recovery:FrontendUrl"] ?? (environment.IsDevelopment() ? "http://localhost:4200" : "");
        if (!Uri.TryCreate(frontend, UriKind.Absolute, out var origin)
            || (origin.Scheme != Uri.UriSchemeHttps && !(environment.IsDevelopment() && origin.IsLoopback)))
            throw new InvalidOperationException("Configura una URL de recuperación válida.");

        var resetUrl = new UriBuilder(new Uri(origin, "/restablecer"))
        {
            Fragment = $"id={Uri.EscapeDataString(id)}&token={Uri.EscapeDataString(token)}"
        };
        var from = config["Recovery:From"] ?? (environment.IsDevelopment() ? "homelab@example.invalid" : "");
        using var message = new MailMessage(from, address, "Recuperación de contraseña · HomeLab DannSe",
            $"Abre este enlace durante los próximos 30 minutos para crear una nueva contraseña:\n\n{resetUrl.Uri.AbsoluteUri}");
        using var client = new SmtpClient();
        if (!string.IsNullOrWhiteSpace(pickup))
        {
            Directory.CreateDirectory(pickup);
            client.DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory;
            client.PickupDirectoryLocation = Path.GetFullPath(pickup);
        }
        else
        {
            client.Host = host!;
            client.Port = config.GetValue("Recovery:Smtp:Port", 587);
            client.EnableSsl = true;
            if (config["Recovery:Smtp:UserName"] is { } username)
                client.Credentials = new NetworkCredential(username, config["Recovery:Smtp:Password"]);
        }

        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(8));
            await client.SendMailAsync(message, timeout.Token);
        }
        catch (Exception error) when (error is SmtpException or IOException or OperationCanceledException)
        {
            logger.LogWarning("No se pudo entregar una solicitud de recuperación ({ErrorType}).", error.GetType().Name);
        }
    }
}
