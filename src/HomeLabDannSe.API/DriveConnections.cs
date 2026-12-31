using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Caching.Memory;

namespace HomeLabDannSe.API;

public sealed class DriveConnections(IMemoryCache cache)
{
    internal sealed record Pending(string State, string Verifier)
    {
        public string Challenge => WebEncoders.Base64UrlEncode(SHA256.HashData(Encoding.ASCII.GetBytes(Verifier)));
    }

    private readonly object gate = new();

    internal Pending Begin(string session)
    {
        var pending = new Pending(RandomValue(), RandomValue());
        lock (gate)
        {
            cache.Remove(("drive-exchange", session));
            cache.Set(("drive-pending", session), pending, TimeSpan.FromMinutes(5));
        }
        return pending;
    }

    internal Pending? Take(string session, string state)
    {
        lock (gate)
        {
            var key = ("drive-pending", session);
            if (!cache.TryGetValue<Pending>(key, out var pending) || pending?.State != state)
                return null;
            cache.Remove(key);
            cache.Set(("drive-exchange", session), pending, TimeSpan.FromMinutes(1));
            return pending;
        }
    }

    internal bool Connect(string session, Pending pending, DriveToken token)
    {
        lock (gate)
        {
            var key = ("drive-exchange", session);
            if (!cache.TryGetValue<Pending>(key, out var exchanging) || !ReferenceEquals(exchanging, pending))
                return false;
            cache.Remove(key);
            cache.Set(("drive-token", session), token.AccessToken, TimeSpan.FromSeconds(Math.Min(token.ExpiresIn, 3600)));
            return true;
        }
    }

    public string? Token(string session) => cache.Get<string>(("drive-token", session));

    public void ForgetToken(string session, string token)
    {
        lock (gate)
            if (Token(session) == token)
                cache.Remove(("drive-token", session));
    }

    public void Disconnect(string session)
    {
        lock (gate)
        {
            cache.Remove(("drive-pending", session));
            cache.Remove(("drive-exchange", session));
            cache.Remove(("drive-token", session));
        }
    }

    private static string RandomValue() => WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
}
