import "./ModelosMoto.css";

const pastaImagens = `${import.meta.env.BASE_URL}images/motos/`;

const modelos = [
  {
    nome: "Flip V-01 · 1ª geração",
    fotos: [["v01.webp", "Modelo V-01"]],
  },
  {
    nome: "Flip V-01 · 2ª geração",
    fotos: [["v01.webp", "Modelo V-01"]],
    tabela: "v01-segunda-geracao-codigos.webp",
  },
  {
    nome: "VIPER V-03",
    fotos: [
      ["v03-preta-transparente.webp", "YOYO EV VIPER V-03 preta"],
      ["v03-preta.webp", "VIPER V-03 preta, foto original"],
      ["v03-preta-2.webp", "VIPER V-03 preta, outra vista"],
      ["v03-vermelha.webp", "VIPER V-03 vermelha"],
      ["v03-vermelha-2.webp", "VIPER V-03 vermelha, segunda vista"],
      ["v03-vermelha-3.webp", "VIPER V-03 vermelha, terceira vista"],
      ["v03-branca.webp", "VIPER V-03 branca"],
    ],
  },
  {
    nome: "Walf V-06",
    fotos: [["v06.webp", "Modelo V-06"]],
  },
  {
    nome: "Lince V-10",
    fotos: [["v10-lince.webp", "V-10 Lince marrom"]],
  },
];

export const nomesModelosYoyo = modelos.map(({ nome }) => nome);

export function MaterialModeloMoto({ nome }) {
  const modelo = modelos.find((item) => item.nome === nome);
  if (!modelo) return null;

  return (
    <section className="modelo-moto" aria-label={`Material de ${nome}`}>
      <h3>{nome}</h3>
      <div className="modelo-moto-fotos">
        {modelo.fotos.map(([arquivo, legenda]) => (
          <a key={arquivo} href={pastaImagens + arquivo} target="_blank" rel="noreferrer">
            <img src={pastaImagens + arquivo} alt={legenda} loading="lazy" />
          </a>
        ))}
      </div>
      {modelo.tabela && (
        <a className="modelo-moto-tabela" href={pastaImagens + modelo.tabela} target="_blank" rel="noreferrer">
          Abrir tabela de códigos e soluções · 2ª geração
        </a>
      )}
    </section>
  );
}
