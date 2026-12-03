using System;
using GastronomiaMarketplace.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using NetTopologySuite.Geometries;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace GastronomiaMarketplace.Infrastructure.Persistence.Migrations
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20261201174910_EntregaStatus")]
    partial class EntregaStatus
    {

        protected override void BuildTargetModel(ModelBuilder modelBuilder)
        {
#pragma warning disable 612, 618
            modelBuilder
                .HasAnnotation("ProductVersion", "10.0.0")
                .HasAnnotation("Relational:MaxIdentifierLength", 63);

            NpgsqlModelBuilderExtensions.HasPostgresExtension(modelBuilder, "postgis");
            NpgsqlModelBuilderExtensions.UseIdentityByDefaultColumns(modelBuilder);

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.AuditLog", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<string>("Acao")
                        .IsRequired()
                        .HasColumnType("varchar(100)");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamp with time zone");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("DataUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("Detalhes")
                        .HasColumnType("text");

                    b.Property<string>("Entidade")
                        .IsRequired()
                        .HasColumnType("varchar(100)");

                    b.Property<string>("EntidadeId")
                        .IsRequired()
                        .HasColumnType("varchar(100)");

                    b.Property<string>("IpOrigem")
                        .HasColumnType("varchar(45)");

                    b.Property<bool>("IsDeleted")
                        .HasColumnType("boolean");

                    b.Property<string>("UserAgent")
                        .HasColumnType("varchar(500)");

                    b.Property<Guid?>("UsuarioId")
                        .HasColumnType("uuid");

                    b.Property<string>("ValoresAntigosJson")
                        .HasColumnType("jsonb");

                    b.Property<string>("ValoresNovosJson")
                        .HasColumnType("jsonb");

                    b.HasKey("Id");

                    b.HasIndex("DataUtc");

                    b.HasIndex("Entidade", "EntidadeId");

                    b.HasIndex("UsuarioId", "DataUtc");

                    b.ToTable("AuditLogs", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.CategoriaLoja", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<bool>("Ativo")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(true);

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("IconeUrl")
                        .HasColumnType("varchar(500)");

                    b.Property<bool>("IsDeleted")
                        .HasColumnType("boolean");

                    b.Property<string>("Nome")
                        .IsRequired()
                        .HasColumnType("varchar(100)");

                    b.Property<int>("OrdemExibicao")
                        .HasColumnType("integer");

                    b.Property<string>("Slug")
                        .IsRequired()
                        .HasColumnType("varchar(100)");

                    b.HasKey("Id");

                    b.HasIndex("Slug")
                        .IsUnique();

                    b.ToTable("CategoriasLoja", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ConfiguracaoGlobal", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<bool>("IsDeleted")
                        .HasColumnType("boolean");

                    b.Property<decimal>("TaxaComissaoPadraoPercentual")
                        .HasColumnType("numeric(5,2)");

                    b.Property<DateTime>("VigenciaDesde")
                        .HasColumnType("timestamptz");

                    b.HasKey("Id");

                    b.ToTable("ConfiguracoesGlobais", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ConsentimentoLgpd", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<bool>("Ativo")
                        .HasColumnType("boolean");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("ConcedidoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("IpOrigem")
                        .HasColumnType("varchar(45)");

                    b.Property<bool>("IsDeleted")
                        .HasColumnType("boolean");

                    b.Property<string>("MotivoRevogacao")
                        .HasColumnType("varchar(500)");

                    b.Property<DateTime?>("RevogadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("TextoConsentimento")
                        .IsRequired()
                        .HasColumnType("text");

                    b.Property<short>("Tipo")
                        .HasColumnType("smallint");

                    b.Property<string>("UserAgent")
                        .HasColumnType("varchar(500)");

                    b.Property<Guid>("UsuarioId")
                        .HasColumnType("uuid");

                    b.HasKey("Id");

                    b.HasIndex("UsuarioId", "Tipo");

                    b.ToTable("ConsentimentosLgpd", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ItemAgenda", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime>("AprovadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<bool>("IsDeleted")
                        .HasColumnType("boolean");

                    b.Property<Guid>("LojaId")
                        .HasColumnType("uuid");

                    b.Property<Guid>("PedidoId")
                        .HasColumnType("uuid");

                    b.Property<DateTime?>("ProntoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<short>("Status")
                        .HasColumnType("smallint");

                    b.Property<Guid>("VendedorId")
                        .HasColumnType("uuid");

                    b.HasKey("Id");

                    b.HasIndex("PedidoId")
                        .IsUnique();

                    b.HasIndex("LojaId", "AprovadoEmUtc");

                    b.HasIndex("VendedorId", "Status");

                    b.HasIndex("LojaId", "Status", "AprovadoEmUtc");

                    b.ToTable("ItensAgenda", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ItemPedido", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamp with time zone");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<bool>("IsDeleted")
                        .HasColumnType("boolean");

                    b.Property<Guid>("PedidoId")
                        .HasColumnType("uuid");

                    b.Property<decimal>("PrecoUnitario")
                        .HasColumnType("numeric(10,2)");

                    b.Property<bool>("ProdutoAtivo")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(true);

                    b.Property<Guid>("ProdutoId")
                        .HasColumnType("uuid");

                    b.Property<string>("ProdutoNomeSnapshot")
                        .IsRequired()
                        .HasColumnType("varchar(150)");

                    b.Property<int>("Quantidade")
                        .HasColumnType("integer");

                    b.Property<decimal>("Subtotal")
                        .HasColumnType("numeric(10,2)");

                    b.HasKey("Id");

                    b.HasIndex("PedidoId");

                    b.HasIndex("ProdutoId");

                    b.ToTable("ItensDoPedido", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Loja", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<bool>("Aprovado")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<bool>("Ativo")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(true);

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<Guid>("CategoriaLojaId")
                        .HasColumnType("uuid");

                    b.Property<string>("Cep")
                        .IsRequired()
                        .HasColumnType("varchar(9)");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("Descricao")
                        .HasColumnType("text");

                    b.Property<string>("EnderecoComercial")
                        .IsRequired()
                        .HasColumnType("varchar(500)");

                    b.Property<string>("FotoUrl")
                        .HasColumnType("varchar(500)");

                    b.Property<string>("HorarioFuncionamentoJson")
                        .HasColumnType("jsonb");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<Point>("Localizacao")
                        .IsRequired()
                        .HasColumnType("geography (point)");

                    b.Property<string>("Nome")
                        .IsRequired()
                        .HasColumnType("varchar(150)");

                    b.Property<decimal?>("TaxaComissaoPercentual")
                        .HasColumnType("numeric(5,2)");

                    b.Property<Guid>("VendedorId")
                        .HasColumnType("uuid");

                    b.HasKey("Id");

                    b.HasIndex("CategoriaLojaId");

                    b.HasIndex("Localizacao");

                    NpgsqlIndexBuilderExtensions.HasMethod(b.HasIndex("Localizacao"), "GIST");

                    b.HasIndex("VendedorId")
                        .IsUnique();

                    b.HasIndex("Ativo", "Aprovado");

                    b.ToTable("Lojas", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Notificacao", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("EntidadeId")
                        .HasColumnType("varchar(100)");

                    b.Property<string>("EntidadeTipo")
                        .HasColumnType("varchar(100)");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<bool>("Lida")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<DateTime?>("LidaEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("Mensagem")
                        .IsRequired()
                        .HasColumnType("text");

                    b.Property<short>("Tipo")
                        .HasColumnType("smallint");

                    b.Property<string>("Titulo")
                        .IsRequired()
                        .HasColumnType("varchar(200)");

                    b.Property<string>("Url")
                        .HasColumnType("varchar(500)");

                    b.Property<Guid?>("UsuarioId")
                        .HasColumnType("uuid");

                    b.HasKey("Id");

                    b.HasIndex("CriadoEmUtc");

                    b.HasIndex("Lida");

                    b.HasIndex("UsuarioId");

                    b.ToTable("Notificacoes", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Pagamento", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("CodigoTransacao")
                        .HasColumnType("varchar(200)");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<string>("Meio")
                        .IsRequired()
                        .HasColumnType("varchar(50)");

                    b.Property<string>("MotivoRecusa")
                        .HasColumnType("varchar(500)");

                    b.Property<Guid>("PedidoId")
                        .HasColumnType("uuid");

                    b.Property<DateTime?>("ProcessadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<short>("Status")
                        .HasColumnType("smallint");

                    b.Property<decimal>("Valor")
                        .HasColumnType("numeric(10,2)");

                    b.HasKey("Id");

                    b.HasIndex("PedidoId")
                        .IsUnique();

                    b.HasIndex("Status", "CriadoEmUtc");

                    b.ToTable("Pagamentos", null, t =>
                        {
                            t.HasCheckConstraint("CK_Pagamentos_Status", "\"Status\" IN (1,2,3,4)");
                        });
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Pedido", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AprovadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<Guid>("ClienteId")
                        .HasColumnType("uuid");

                    b.Property<string>("ClienteNomeSnapshot")
                        .HasColumnType("varchar(200)");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<double>("DistanciaKm")
                        .HasColumnType("double precision");

                    b.Property<DateTime?>("EntregueEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<int>("EtaMinutos")
                        .HasColumnType("integer");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<Guid>("LojaId")
                        .HasColumnType("uuid");

                    b.Property<short>("Modalidade")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("smallint")
                        .HasDefaultValue((short)1);

                    b.Property<string>("MotivoCancelamento")
                        .HasColumnType("varchar(500)");

                    b.Property<string>("PixPayload")
                        .HasColumnType("text");

                    b.Property<DateTime?>("PixSimuladoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime?>("SaiuParaEntregaEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<short>("Status")
                        .HasColumnType("smallint");

                    b.Property<decimal?>("TaxaComissaoPercentual")
                        .HasColumnType("numeric(5,2)");

                    b.Property<decimal?>("TaxaComissaoValor")
                        .HasColumnType("numeric(10,2)");

                    b.Property<decimal>("TaxaEntrega")
                        .HasColumnType("numeric(10,2)");

                    b.Property<decimal>("ValorBruto")
                        .HasColumnType("numeric(10,2)");

                    b.Property<decimal?>("ValorLiquidoVendedor")
                        .HasColumnType("numeric(10,2)");

                    b.HasKey("Id");

                    b.HasIndex("ClienteId");

                    b.HasIndex("CriadoEmUtc");

                    b.HasIndex("LojaId");

                    b.HasIndex("Status");

                    b.ToTable("Pedidos", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Produto", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<bool>("Aprovado")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<bool>("Ativo")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(true);

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<Guid?>("CategoriaLojaId")
                        .HasColumnType("uuid");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("Descricao")
                        .HasColumnType("text");

                    b.Property<string>("ImagemUrl")
                        .HasColumnType("varchar(1000)");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<Guid>("LojaId")
                        .HasColumnType("uuid");

                    b.Property<string>("Nome")
                        .IsRequired()
                        .HasColumnType("varchar(150)");

                    b.Property<decimal>("Preco")
                        .HasColumnType("numeric(10,2)");

                    b.Property<int>("QuantidadeEmEstoque")
                        .HasColumnType("integer");

                    b.Property<uint>("xmin")
                        .IsConcurrencyToken()
                        .ValueGeneratedOnAddOrUpdate()
                        .HasColumnType("xid")
                        .HasColumnName("xmin");

                    b.HasKey("Id");

                    b.HasIndex("LojaId");

                    b.HasIndex("Nome");

                    b.HasIndex("LojaId", "Ativo", "Aprovado");

                    b.ToTable("Produtos", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Reembolso", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<string>("Motivo")
                        .IsRequired()
                        .HasColumnType("varchar(500)");

                    b.Property<Guid>("PagamentoId")
                        .HasColumnType("uuid");

                    b.Property<DateTime>("ProcessadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<decimal>("Valor")
                        .HasColumnType("numeric(10,2)");

                    b.HasKey("Id");

                    b.HasIndex("PagamentoId");

                    b.HasIndex("ProcessadoEmUtc");

                    b.ToTable("Reembolsos", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Solicitacao", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<Guid?>("AtorDecisaoId")
                        .HasColumnType("uuid");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("DadosAlteradosJson")
                        .HasColumnType("jsonb");

                    b.Property<DateTime?>("DecididaEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("Descricao")
                        .IsRequired()
                        .HasColumnType("text");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<string>("MotivoRecusa")
                        .HasColumnType("varchar(500)");

                    b.Property<short>("Status")
                        .HasColumnType("smallint");

                    b.Property<short>("Tipo")
                        .HasColumnType("smallint");

                    b.Property<string>("Titulo")
                        .IsRequired()
                        .HasColumnType("varchar(200)");

                    b.Property<Guid>("UsuarioId")
                        .HasColumnType("uuid");

                    b.HasKey("Id");

                    b.HasIndex("Tipo");

                    b.HasIndex("UsuarioId");

                    b.HasIndex("Status", "CriadoEmUtc");

                    b.ToTable("Solicitacoes", null, t =>
                        {
                            t.HasCheckConstraint("CK_Solicitacoes_Status", "\"Status\" IN (1,2,3)");

                            t.HasCheckConstraint("CK_Solicitacoes_Tipo", "\"Tipo\" IN (1,2,3,4,5)");
                        });
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Usuario", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<string>("AlergiasSeveras")
                        .HasColumnType("text");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<DateTime?>("BloqueadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<Guid?>("BloqueadoPorId")
                        .HasColumnType("uuid");

                    b.Property<string>("Cep")
                        .HasColumnType("varchar(9)");

                    b.Property<string>("Cpf")
                        .HasColumnType("varchar(11)");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("Email")
                        .IsRequired()
                        .HasColumnType("varchar(254)");

                    b.Property<string>("EnderecoAtual")
                        .HasColumnType("varchar(500)");

                    b.Property<bool>("IsAnonimizado")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<bool>("IsBloqueado")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<string>("MotivoBloqueio")
                        .HasColumnType("varchar(500)");

                    b.Property<string>("NomeCompleto")
                        .IsRequired()
                        .HasColumnType("varchar(200)");

                    b.Property<string>("ObservacoesSaude")
                        .HasColumnType("text");

                    b.Property<short>("Papel")
                        .HasColumnType("smallint");

                    b.Property<string>("RestricoesAlimentares")
                        .HasColumnType("text");

                    b.Property<string>("SenhaHash")
                        .IsRequired()
                        .HasColumnType("varchar(255)");

                    b.Property<string>("Telefone")
                        .HasColumnType("varchar(20)");

                    b.HasKey("Id");

                    b.HasIndex("Cpf")
                        .IsUnique();

                    b.HasIndex("Email")
                        .IsUnique();

                    b.ToTable("Usuarios", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Vendedor", b =>
                {
                    b.Property<Guid>("Id")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("uuid")
                        .HasDefaultValueSql("gen_random_uuid()");

                    b.Property<DateTime?>("AtualizadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<Guid>("CategoriaLojaId")
                        .HasColumnType("uuid");

                    b.Property<string>("Cep")
                        .IsRequired()
                        .HasColumnType("varchar(9)");

                    b.Property<string>("Cnpj")
                        .HasColumnType("varchar(14)");

                    b.Property<DateTime>("CriadoEmUtc")
                        .HasColumnType("timestamptz");

                    b.Property<string>("EnderecoComercial")
                        .IsRequired()
                        .HasColumnType("varchar(500)");

                    b.Property<string>("FotoUrl")
                        .HasColumnType("varchar(500)");

                    b.Property<string>("HorarioFuncionamentoJson")
                        .HasColumnType("jsonb");

                    b.Property<bool>("IsDeleted")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("boolean")
                        .HasDefaultValue(false);

                    b.Property<double>("Latitude")
                        .HasColumnType("double precision");

                    b.Property<double>("Longitude")
                        .HasColumnType("double precision");

                    b.Property<string>("MotivoRejeicao")
                        .HasColumnType("varchar(500)");

                    b.Property<string>("NomeLoja")
                        .IsRequired()
                        .HasColumnType("varchar(150)");

                    b.Property<short>("Status")
                        .HasColumnType("smallint");

                    b.Property<string>("Telefone")
                        .IsRequired()
                        .HasColumnType("varchar(20)");

                    b.Property<Guid>("UsuarioId")
                        .HasColumnType("uuid");

                    b.HasKey("Id");

                    b.HasIndex("CategoriaLojaId");

                    b.HasIndex("Status");

                    b.HasIndex("UsuarioId")
                        .IsUnique();

                    b.ToTable("Vendedores", (string)null);
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ConsentimentoLgpd", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Usuario", null)
                        .WithMany()
                        .HasForeignKey("UsuarioId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ItemAgenda", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Loja", null)
                        .WithMany()
                        .HasForeignKey("LojaId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Pedido", "Pedido")
                        .WithOne()
                        .HasForeignKey("GastronomiaMarketplace.Domain.Entities.ItemAgenda", "PedidoId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("Pedido");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.ItemPedido", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Pedido", "Pedido")
                        .WithMany("Itens")
                        .HasForeignKey("PedidoId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("Pedido");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Loja", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.CategoriaLoja", "CategoriaLoja")
                        .WithMany("Lojas")
                        .HasForeignKey("CategoriaLojaId")
                        .OnDelete(DeleteBehavior.Restrict)
                        .IsRequired();

                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Vendedor", "Vendedor")
                        .WithOne("Loja")
                        .HasForeignKey("GastronomiaMarketplace.Domain.Entities.Loja", "VendedorId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("CategoriaLoja");

                    b.Navigation("Vendedor");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Pagamento", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Pedido", "Pedido")
                        .WithMany()
                        .HasForeignKey("PedidoId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("Pedido");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Pedido", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Usuario", "Cliente")
                        .WithMany()
                        .HasForeignKey("ClienteId")
                        .OnDelete(DeleteBehavior.Restrict)
                        .IsRequired();

                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Loja", "Loja")
                        .WithMany()
                        .HasForeignKey("LojaId")
                        .OnDelete(DeleteBehavior.Restrict)
                        .IsRequired();

                    b.Navigation("Cliente");

                    b.Navigation("Loja");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Produto", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Loja", "Loja")
                        .WithMany()
                        .HasForeignKey("LojaId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("Loja");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Reembolso", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Pagamento", "Pagamento")
                        .WithMany()
                        .HasForeignKey("PagamentoId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("Pagamento");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Solicitacao", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Usuario", "Usuario")
                        .WithMany()
                        .HasForeignKey("UsuarioId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("Usuario");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Vendedor", b =>
                {
                    b.HasOne("GastronomiaMarketplace.Domain.Entities.CategoriaLoja", "CategoriaLoja")
                        .WithMany()
                        .HasForeignKey("CategoriaLojaId")
                        .OnDelete(DeleteBehavior.Restrict)
                        .IsRequired();

                    b.HasOne("GastronomiaMarketplace.Domain.Entities.Usuario", "Usuario")
                        .WithOne("Vendedor")
                        .HasForeignKey("GastronomiaMarketplace.Domain.Entities.Vendedor", "UsuarioId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();

                    b.Navigation("CategoriaLoja");

                    b.Navigation("Usuario");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.CategoriaLoja", b =>
                {
                    b.Navigation("Lojas");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Pedido", b =>
                {
                    b.Navigation("Itens");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Usuario", b =>
                {
                    b.Navigation("Vendedor");
                });

            modelBuilder.Entity("GastronomiaMarketplace.Domain.Entities.Vendedor", b =>
                {
                    b.Navigation("Loja");
                });
#pragma warning restore 612, 618
        }
    }
}
