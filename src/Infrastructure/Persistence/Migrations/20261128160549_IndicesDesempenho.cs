using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GastronomiaMarketplace.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class IndicesDesempenho : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Produtos_LojaId_Ativo_Aprovado",
                table: "Produtos",
                columns: new[] { "LojaId", "Ativo", "Aprovado" });

            migrationBuilder.CreateIndex(
                name: "IX_Produtos_Nome",
                table: "Produtos",
                column: "Nome");

            migrationBuilder.CreateIndex(
                name: "IX_Lojas_Ativo_Aprovado",
                table: "Lojas",
                columns: new[] { "Ativo", "Aprovado" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Produtos_LojaId_Ativo_Aprovado",
                table: "Produtos");

            migrationBuilder.DropIndex(
                name: "IX_Produtos_Nome",
                table: "Produtos");

            migrationBuilder.DropIndex(
                name: "IX_Lojas_Ativo_Aprovado",
                table: "Lojas");
        }
    }
}
