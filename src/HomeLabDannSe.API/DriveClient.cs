using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.WebUtilities;

namespace HomeLabDannSe.API;

internal sealed record DriveOptions(string ClientId, string ClientSecret, Uri RedirectUri);
internal sealed record DriveToken(
    [property: JsonPropertyName("access_token")] string AccessToken,
    [property: JsonPropertyName("expires_in")] int ExpiresIn,
    string Scope);
public sealed record DriveItem(string Id, string Name, string MimeType, DateTimeOffset? ModifiedTime, string? WebViewLink)
{
    public bool IsFolder => MimeType == DriveClient.FolderMimeType;
}
public sealed record DrivePage(IReadOnlyList<DriveItem> Files, string? NextPageToken = null);

public sealed class DriveClient(HttpClient http)
{
    internal const string Scope = "https://www.googleapis.com/auth/drive.metadata.readonly";
    internal const string FolderMimeType = "application/vnd.google-apps.folder";

    internal static string AuthorizeUrl(DriveOptions options, string state, string challenge) =>
        QueryHelpers.AddQueryString("https://accounts.google.com/o/oauth2/v2/auth", new Dictionary<string, string?>
        {
            ["client_id"] = options.ClientId,
            ["redirect_uri"] = options.RedirectUri.AbsoluteUri,
            ["response_type"] = "code",
            ["scope"] = Scope,
            ["access_type"] = "online",
            ["state"] = state,
            ["code_challenge"] = challenge,
            ["code_challenge_method"] = "S256",
        });

    internal async Task<DriveToken?> ExchangeAsync(DriveOptions options, string code, string verifier, CancellationToken ct)
    {
        using var content = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["client_id"] = options.ClientId,
            ["client_secret"] = options.ClientSecret,
            ["redirect_uri"] = options.RedirectUri.AbsoluteUri,
            ["grant_type"] = "authorization_code",
            ["code"] = code,
            ["code_verifier"] = verifier,
        });
        using var response = await http.PostAsync("https://oauth2.googleapis.com/token", content, ct);
        return response.IsSuccessStatusCode ? await response.Content.ReadFromJsonAsync<DriveToken>(ct) : null;
    }

    public async Task<DrivePage> ListAsync(string token, string folder, string? search, string? page, CancellationToken ct)
    {
        var query = $"'{folder}' in parents and trashed = false";
        if (!string.IsNullOrWhiteSpace(search))
            query += $" and name contains '{search.Replace("\\", "\\\\").Replace("'", "\\'")}'";

        var url = QueryHelpers.AddQueryString("https://www.googleapis.com/drive/v3/files", new Dictionary<string, string?>
        {
            ["q"] = query,
            ["fields"] = "nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink)",
            ["orderBy"] = "folder,name_natural",
            ["spaces"] = "drive",
            ["corpora"] = "user",
            ["pageSize"] = "50",
            ["pageToken"] = page,
        });
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await http.SendAsync(request, ct);
        if (response.StatusCode == HttpStatusCode.Unauthorized)
            throw new HttpRequestException(null, null, HttpStatusCode.Unauthorized);
        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<DrivePage>(ct) ?? new DrivePage([]);
        return result with { Files = result.Files.Select(file => file with { WebViewLink = SafeLink(file.WebViewLink) }).ToArray() };
    }

    private static string? SafeLink(string? link) =>
        Uri.TryCreate(link, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps &&
        uri.IsDefaultPort && uri.UserInfo.Length == 0 && uri.Host is "drive.google.com" or "docs.google.com"
            ? uri.AbsoluteUri : null;
}
