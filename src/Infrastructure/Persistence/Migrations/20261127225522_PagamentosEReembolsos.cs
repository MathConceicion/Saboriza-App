using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GastronomiaMarketplace.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PagamentosEReembolsos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Pagamentos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    PedidoId = table.Column<Guid>(type: "uuid", nullable: false),
                    Valor = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    Meio = table.Column<string>(type: "varchar(50)", nullable: false),
                    CodigoTransacao = table.Column<string>(type: "varchar(200)", nullable: true),
                    Status = table.Column<short>(type: "smallint", nullable: false),
                    ProcessadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: true),
                    MotivoRecusa = table.Column<string>(type: "varchar(500)", nullable: true),
                    CriadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: false),
                    AtualizadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: true),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Pagamentos", x => x.Id);
                    table.CheckConstraint("CK_Pagamentos_Status", "\"Status\" IN (1,2,3,4)");
                    table.ForeignKey(
                        name: "FK_Pagamentos_Pedidos_PedidoId",
                        column: x => x.PedidoId,
                        principalTable: "Pedidos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Reembolsos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    PagamentoId = table.Column<Guid>(type: "uuid", nullable: false),
                    Valor = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    Motivo = table.Column<string>(type: "varchar(500)", nullable: false),
                    ProcessadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: false),
                    CriadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: false),
                    AtualizadoEmUtc = table.Column<DateTime>(type: "timestamptz", nullable: true),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reembolsos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Reembolsos_Pagamentos_PagamentoId",
                        column: x => x.PagamentoId,
                        principalTable: "Pagamentos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Pagamentos_PedidoId",
                table: "Pagamentos",
                column: "PedidoId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Pagamentos_Status_CriadoEmUtc",
                table: "Pagamentos",
                columns: new[] { "Status", "CriadoEmUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_Reembolsos_PagamentoId",
                table: "Reembolsos",
                column: "PagamentoId");

            migrationBuilder.CreateIndex(
                name: "IX_Reembolsos_ProcessadoEmUtc",
                table: "Reembolsos",
                column: "ProcessadoEmUtc");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Reembolsos");

            migrationBuilder.DropTable(
                name: "Pagamentos");
        }
    }
}
