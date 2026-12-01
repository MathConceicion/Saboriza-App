namespace GastronomiaMarketplace.Application.Vendedores.Commands.DefinirHorarioSemanal;

using FluentValidation;
using GastronomiaMarketplace.Domain.ValueObjects;

public sealed class DefinirHorarioSemanalCommandValidator : AbstractValidator<DefinirHorarioSemanalCommand>
{
    public DefinirHorarioSemanalCommandValidator()
    {
        RuleFor(x => x.LojaId)
            .NotEmpty().WithMessage("LojaId é obrigatório.");

        RuleFor(x => x.AtorUsuarioId)
            .NotEmpty().WithMessage("Usuário autenticado é obrigatório.");

        RuleFor(x => x.HorariosJson)
            .NotEmpty().WithMessage("Informe os horários de funcionamento.")
            .MaximumLength(HorarioSemanal.TamanhoMaximoJson).WithMessage($"Payload excede {HorarioSemanal.TamanhoMaximoJson} caracteres.")
            .Must(HorarioSemanal.EhValido).WithMessage("Horário semanal inválido. Use dias de 1 a 7 sem repetição, HH:mm e abertura anterior ao fechamento.");

        RuleFor(x => x)
            .Must(x => x.IsAdmin || x.AtorVendorId.HasValue)
            .WithMessage("Apenas vendedores ou administradores podem alterar horários.")
            .WithName("Autorização");
    }
}
