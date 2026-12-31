using HomeLabDannSe.Business;
using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HomeLabDannSe.API;

[ApiController]
[Authorize(Roles = AppRoles.Administrator)]
[Route("api/admin/users")]
public sealed class AdminController(AccountService accounts, ILogger<AdminController> logger) : ControllerBase
{
    [HttpGet]
    public Task<List<AdminUser>> List(CancellationToken ct) => accounts.ListUsersAsync(ct);

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> SetStatus(string id, UserStatusRequest request, CancellationToken ct)
    {
        var actor = (AppUser)HttpContext.Items[typeof(AppUser)]!;
        if (!await accounts.SetActiveAsync(actor.Id, id, request.IsActive!.Value, ct))
            return Problem("No se pudo cambiar el estado de la cuenta.", statusCode: 409);

        logger.LogInformation("Account status set to {IsActive} for {TargetId} by {ActorId}.",
            request.IsActive.Value, id, actor.Id);
        return NoContent();
    }
}
