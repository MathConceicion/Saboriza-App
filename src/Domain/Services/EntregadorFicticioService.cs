namespace GastronomiaMarketplace.Domain.Services;

using System.Security.Cryptography;
using System.Text;

public sealed record EntregadorFicticio(string Nome, string Veiculo, string Placa, decimal Nota, string CodigoEntrega);

public static class EntregadorFicticioService
{
    private static readonly string[] Nomes =
    [
        "Rafael", "Juliana", "Marcos", "Aline", "Diego", "Carla", "Bruno", "Fernanda"
    ];

    private static readonly string[] Veiculos =
    [
        "Moto Honda CG 160", "Moto Yamaha Factor", "Moto Titan 150", "Bicicleta elétrica"
    ];

    private static readonly string[] Placas =
    [
        "FKS-2A41", "RJT-7C09", "BHV-1D88", "MTP-4E32", "QZN-9F17", "LCR-3G65"
    ];

    public static EntregadorFicticio Gerar(Guid pedidoId)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(pedidoId.ToString("N")));
        var nome = Nomes[hash[0] % Nomes.Length];
        var veiculo = Veiculos[hash[1] % Veiculos.Length];
        var placa = Placas[hash[2] % Placas.Length];
        var codigo = string.Concat(hash.Skip(3).Take(4).Select(b => (char)('0' + b % 10)));
        return new EntregadorFicticio(nome, veiculo, placa, 4.9m, codigo);
    }
}
