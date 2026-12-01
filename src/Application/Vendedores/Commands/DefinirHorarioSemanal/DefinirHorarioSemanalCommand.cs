namespace GastronomiaMarketplace.Application.Vendedores.Commands.DefinirHorarioSemanal;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record DefinirHorarioSemanalCommand(
    Guid LojaId,
    Guid AtorUsuarioId,
    Guid? AtorVendorId,
    bool IsAdmin,
    string HorariosJson) : IRequest<Result<Guid>>;
