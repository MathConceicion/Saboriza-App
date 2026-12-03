using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GastronomiaMarketplace.Infrastructure.Persistence.Migrations
{
    public partial class EntregaSimulada : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<double>(
                name: "DistanciaKm",
                table: "Pedidos",
                type: "double precision",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<int>(
                name: "EtaMinutos",
                table: "Pedidos",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<short>(
                name: "Modalidade",
                table: "Pedidos",
                type: "smallint",
                nullable: false,
                defaultValue: (short)1);

            migrationBuilder.AddColumn<decimal>(
                name: "TaxaEntrega",
                table: "Pedidos",
                type: "numeric(10,2)",
                nullable: false,
                defaultValue: 0m);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DistanciaKm",
                table: "Pedidos");

            migrationBuilder.DropColumn(
                name: "EtaMinutos",
                table: "Pedidos");

            migrationBuilder.DropColumn(
                name: "Modalidade",
                table: "Pedidos");

            migrationBuilder.DropColumn(
                name: "TaxaEntrega",
                table: "Pedidos");
        }
    }
}
