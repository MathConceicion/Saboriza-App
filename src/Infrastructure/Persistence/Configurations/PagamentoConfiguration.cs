namespace GastronomiaMarketplace.Infrastructure.Persistence.Configurations;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using GastronomiaMarketplace.Domain.Entities;

public sealed class PagamentoConfiguration : IEntityTypeConfiguration<Pagamento>
{
    public void Configure(EntityTypeBuilder<Pagamento> b)
    {
        b.ToTable("Pagamentos", t => t.HasCheckConstraint("CK_Pagamentos_Status", "\"Status\" IN (1,2,3,4)"));
        b.HasKey(p => p.Id);
        b.Property(p => p.Id).HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        b.Property(p => p.PedidoId).HasColumnType("uuid").IsRequired();
        b.Property(p => p.Valor).HasColumnType("numeric(10,2)").IsRequired();
        b.Property(p => p.Meio).HasColumnType("varchar(50)").IsRequired();
        b.Property(p => p.CodigoTransacao).HasColumnType("varchar(200)");
        b.Property(p => p.Status).HasColumnType("smallint").IsRequired();
        b.Property(p => p.ProcessadoEmUtc).HasColumnType("timestamptz");
        b.Property(p => p.MotivoRecusa).HasColumnType("varchar(500)");
        b.Property(p => p.CriadoEmUtc).HasColumnType("timestamptz").IsRequired();
        b.Property(p => p.AtualizadoEmUtc).HasColumnType("timestamptz");
        b.Property(p => p.IsDeleted).HasColumnType("boolean").HasDefaultValue(false);
        b.HasOne(p => p.Pedido).WithMany().HasForeignKey(p => p.PedidoId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(p => p.PedidoId).IsUnique();
        b.HasIndex(p => new { p.Status, p.CriadoEmUtc });
        b.HasQueryFilter(p => !p.IsDeleted);
    }
}
