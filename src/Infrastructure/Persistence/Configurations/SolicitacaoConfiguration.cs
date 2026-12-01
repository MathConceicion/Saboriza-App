namespace GastronomiaMarketplace.Infrastructure.Persistence.Configurations;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using GastronomiaMarketplace.Domain.Entities;

public sealed class SolicitacaoConfiguration : IEntityTypeConfiguration<Solicitacao>
{
    public void Configure(EntityTypeBuilder<Solicitacao> b)
    {
        b.ToTable("Solicitacoes", t =>
        {
            t.HasCheckConstraint("CK_Solicitacoes_Tipo", "\"Tipo\" IN (1,2,3,4,5)");
            t.HasCheckConstraint("CK_Solicitacoes_Status", "\"Status\" IN (1,2,3)");
        });
        b.HasKey(s => s.Id);
        b.Property(s => s.Id).HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        b.Property(s => s.UsuarioId).HasColumnType("uuid").IsRequired();
        b.Property(s => s.Tipo).HasColumnType("smallint").IsRequired();
        b.Property(s => s.Status).HasColumnType("smallint").IsRequired();
        b.Property(s => s.Titulo).HasColumnType("varchar(200)").IsRequired();
        b.Property(s => s.Descricao).HasColumnType("text").IsRequired();
        b.Property(s => s.DadosAlteradosJson).HasColumnType("jsonb");
        b.Property(s => s.AtorDecisaoId).HasColumnType("uuid");
        b.Property(s => s.MotivoRecusa).HasColumnType("varchar(500)");
        b.Property(s => s.DecididaEmUtc).HasColumnType("timestamptz");
        b.Property(s => s.CriadoEmUtc).HasColumnType("timestamptz").IsRequired();
        b.Property(s => s.AtualizadoEmUtc).HasColumnType("timestamptz");
        b.Property(s => s.IsDeleted).HasColumnType("boolean").HasDefaultValue(false);
        b.HasOne(s => s.Usuario).WithMany().HasForeignKey(s => s.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(s => s.UsuarioId);
        b.HasIndex(s => new { s.Status, s.CriadoEmUtc });
        b.HasIndex(s => s.Tipo);
        b.HasQueryFilter(s => !s.IsDeleted);
    }
}
