namespace GastronomiaMarketplace.Infrastructure.Persistence.Configurations;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using GastronomiaMarketplace.Domain.Entities;

public sealed class ReembolsoConfiguration : IEntityTypeConfiguration<Reembolso>
{
    public void Configure(EntityTypeBuilder<Reembolso> b)
    {
        b.ToTable("Reembolsos");
        b.HasKey(r => r.Id);
        b.Property(r => r.Id).HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        b.Property(r => r.PagamentoId).HasColumnType("uuid").IsRequired();
        b.Property(r => r.Valor).HasColumnType("numeric(10,2)").IsRequired();
        b.Property(r => r.Motivo).HasColumnType("varchar(500)").IsRequired();
        b.Property(r => r.ProcessadoEmUtc).HasColumnType("timestamptz").IsRequired();
        b.Property(r => r.CriadoEmUtc).HasColumnType("timestamptz").IsRequired();
        b.Property(r => r.AtualizadoEmUtc).HasColumnType("timestamptz");
        b.Property(r => r.IsDeleted).HasColumnType("boolean").HasDefaultValue(false);
        b.HasOne(r => r.Pagamento).WithMany().HasForeignKey(r => r.PagamentoId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(r => r.PagamentoId);
        b.HasIndex(r => r.ProcessadoEmUtc);
        b.HasQueryFilter(r => !r.IsDeleted);
    }
}
