using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GastronomiaMarketplace.Infrastructure.Persistence.Migrations
{
    public partial class EntregaStatus : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "EntregueEmUtc",
                table: "Pedidos",
                type: "timestamptz",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SaiuParaEntregaEmUtc",
                table: "Pedidos",
                type: "timestamptz",
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EntregueEmUtc",
                table: "Pedidos");

            migrationBuilder.DropColumn(
                name: "SaiuParaEntregaEmUtc",
                table: "Pedidos");
        }
    }
}
