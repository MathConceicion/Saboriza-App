using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GastronomiaMarketplace.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class Solicitacoes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Solicitacoes",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    UsuarioId = table.Column<Guid>(type: "uuid", nullable: false),
                    Tipo = table.Column<short>(type: "smallint", nullable: false),
                    Status = table.Column<short>(type: "smallint", nullable: false),
                    Titulo = table.Column<string>(type: "varchar(200)", nullable: false),
                    Descricao = table.Column<string>(type: "text", nullable: false),
                    DadosAlteradosJson = table.Column<string>(type: "jsonb", nullable: true),
                    AtorDecisaoId = table.Column<Guid>(type: "uuid", nullable: true),
                    MotivoRecusa = table.Column<string>(type: "varchar(500)", nullable: true),
                    DecididaEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: true),
                    CriadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: false),
                    AtualizadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: true),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Solicitacoes", x => x.Id);
                    table.CheckConstraint("CK_Solicitacoes_Status", "\"Status\" IN (1,2,3)");
                    table.CheckConstraint("CK_Solicitacoes_Tipo", "\"Tipo\" IN (1,2,3,4,5)");
                    table.ForeignKey(
                        name: "FK_Solicitacoes_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Solicitacoes_Status_CriadoEmUtc",
                table: "Solicitacoes",
                columns: new[] { "Status", "CriadoEmUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_Solicitacoes_Tipo",
                table: "Solicitacoes",
                column: "Tipo");

            migrationBuilder.CreateIndex(
                name: "IX_Solicitacoes_UsuarioId",
                table: "Solicitacoes",
                column: "UsuarioId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Solicitacoes");
        }
    }
}
