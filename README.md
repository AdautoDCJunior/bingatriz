# Bingatriz

Acompanhamento de bingo ao vivo: quem comanda lança as pedras que saíram do globo, e todo mundo da sala vê a última pedra, as anteriores e a própria cartela digital.

## Subir

Precisa de Docker. Na primeira vez, crie o `.env` e preencha o `SESSION_SECRET`:

```bash
cp .env.example .env
openssl rand -hex 32
```

Depois:

```bash
docker compose up -d --build
```

O sistema abre em http://localhost:8090.

Para jogar com outros celulares no mesmo Wi-Fi, abra pelo IP do computador. No Mac, ele sai de `ipconfig getifaddr en0`; o endereço fica `http://<ip>:8090`. O link de convite usa o endereço em que a sala foi aberta.

## Publicar num servidor

O servidor precisa de Docker e das portas 80 e 443 livres. O Nginx recebe os acessos e é o único exposto na internet; o endereço e o HTTPS passam pela Cloudflare.

Na Cloudflare:

1. **DNS:** registro `A` com o IP do servidor e o proxy ligado (nuvem laranja).
2. **SSL/TLS > Origin Server:** crie um certificado de origem para o endereço.
3. **SSL/TLS > Overview:** modo **Full (strict)**.

No servidor:

```bash
git clone https://github.com/AdautoDCJunior/bingatriz.git /opt/bingatriz
cd /opt/bingatriz
cat > .env <<EOF
COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml
SITE_DOMAIN=bingo.exemplo.com.br
SESSION_SECRET=$(openssl rand -hex 32)
EOF
mkdir -p certs
nano certs/origin.pem
nano certs/origin.key
chmod 600 .env certs/origin.key
docker compose up -d --build --wait
```

Em `origin.pem` vai o certificado de origem, e em `origin.key` a chave privada. A pasta `certs` fica fora do git.

Para atualizar depois, mantendo os dados:

```bash
cd /opt/bingatriz && git pull && docker compose up -d --build --wait
```

## Variáveis

| Variável | Para que serve |
|---|---|
| `APP_PORT` | Porta do sistema no computador |
| `SESSION_SECRET` | Assina a sessão de login. Trocar desconecta todo mundo |
| `SECURE_COOKIE` | Use `true` quando publicar com HTTPS |
| `SITE_DOMAIN` | Só em produção: endereço do site, sem `https://` |
| `COMPOSE_FILE` | Só em produção: junta o `docker-compose.prod.yml` |

## No celular

A tela do jogo é feita primeiro para o celular: última pedra, cartela, avisos e abas cabem sem rolagem. Dá para adicionar à tela inicial e usar como aplicativo.

Publicado com HTTPS, o navegador também mantém a tela acesa durante o jogo. Por `http://` na rede local, os navegadores não permitem isso, e o celular apaga no tempo normal dele.

## Regras

- **75 números ou outra quantidade de 30 a 100:** cartela 5x5 com centro livre. Cada coluna sorteia 5 números da própria faixa (com 75: B 1–15, I 16–30, N 31–45, G 46–60, O 61–75).
- **90 números:** cartela 3x9 com 15 números, 5 por linha e de 1 a 3 por coluna, cada coluna numa dezena.
- Nenhuma cartela se repete na mesma sala.
- O servidor confere o bingo: só vale com os números marcados e já lançados.
- Corrigir uma pedra desfaz o bingo que dependia dela.
- Quem chega com o jogo em andamento nunca recebe uma cartela já batida.

## Login

O login usa só o telefone, sem código de confirmação. Quem souber o número de alguém entra como essa pessoa. Não use com dinheiro envolvido sem antes colocar uma confirmação.

## Desenvolvimento

```
src/shared   regras do bingo e tipos usados pelos dois lados
src/server   API, tempo real e motor de cartelas
src/web      telas em React
tests        testes das regras e do motor
```

```bash
npm ci
npm test
npm run build
```

## Banco de dados

Os dados ficam no volume `bingatriz_mongo-data`. `docker compose down` preserva; `docker compose down -v` apaga tudo.
