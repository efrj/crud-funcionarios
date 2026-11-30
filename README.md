# CRUD de Funcionários

Oi! Este projeto foi desenvolvido como entrega para o desafio técnico de CRUD de funcionários.

A ideia foi construir uma aplicação direta ao ponto, confiável e fácil de rodar. Sendo permitindo cadastrar, consultar, listar, editar e excluir funcionários. A interface calcula automaticamente os dias trabalhados no período (quando há data de demissão) e a carga horária diária do expediente sempre pedindo confirmação em um modal antes de efetivar qualquer cadastro, edição ou exclusão.

## O que foi utilizado

- **Node.js** e **Express** no backend
- **MongoDB** com **Mongoose** para persistência dos dados
- **Moment.js** para manipulação e cálculo de datas e horários (tanto no navegador quanto no servidor)
- **jQuery** para as interações da interface
- **Bootstrap 5** para estilização de formulários, tabelas, cards, alertas, botões e modais

Todos os assets são instalados via `npm` e servidos localmente pelo próprio Express, sem depender de nenhuma CDN externa.

## Como rodar o projeto

### Opção 1: Tudo com Docker (forma mais rápida)

O arquivo `docker-compose.yaml` sobe tanto o **MongoDB** quanto a **aplicação Node.js** já conectados entre si. Basta ter o Docker instalado e rodar:

```bash
docker compose up --build
```

Se preferir rodar em segundo plano:

```bash
docker compose up -d --build
```

Depois disso, é só abrir [http://localhost:3000](http://localhost:3000) no navegador.

Para parar os containers mantendo os dados salvos no volume do MongoDB:

```bash
docker compose down
```

Se quiser parar tudo e apagar também o volume com os dados do banco:

```bash
docker compose down -v
```

### Opção 2: Rodando localmente (sem container para a aplicação)

Se preferir rodar o Node.js direto na sua máquina, você vai precisar de **Node.js 18+** e de um **MongoDB** acessível (local ou subindo apenas o serviço `mongo` com `docker compose up -d mongo`).

```bash
npm install
npm start
```

Depois, acesse [http://localhost:3000](http://localhost:3000).

## Configuração do MongoDB

A aplicação lê duas variáveis de ambiente: `PORT` e `MONGODB_URI`.

- Sem configuração extra, localmente ela usa a porta `3000` e `mongodb://127.0.0.1:27017/funcionarios`.
- No `docker-compose.yaml`, o container da aplicação já aponta automaticamente para `mongodb://mongo:27017/funcionarios`.

Se quiser apontar para outro banco ou usar um MongoDB com autenticação, basta copiar o arquivo de exemplo e ajustar na sua máquina:

```bash
cp .env.example .env
```

O `.env.example` não contém usuário nem senha, e o `.env` está no `.gitignore` para garantir que nenhuma credencial sensível acabe indo para o repositório. Caso queira trocar a URI usada dentro do Docker, você pode definir `DOCKER_MONGODB_URI` no ambiente antes de subir o compose.

## Decisões técnicas

### Por que escolhi jQuery em vez de Angular

O enunciado do desafio permite escolher entre **jQuery** ou **Angular** para o frontend. Eu optei por seguir com **jQuery** por uma questão bem prática de gestão de tempo. Hoje já estou atuando em um emprego em tempo integral e tive uma janela reduzida fora do expediente para me dedicar ao teste.

Montar um projeto Angular do zero com estrutura de módulos/componentes, roteamento, build e integração com o backend consumiria boa parte do tempo disponível apenas em configuração inicial. Escolhendo jQuery consegui focar minha energia no que realmente importa para a entrega, que era atender 100% das regras de negócio e validações e garantir cálculos precisos com Moment.js, caprichar na interface com Bootstrap 5, evitar qualquer dependência de CDN e deixar tudo rodando de primeira com Docker.

### Outras escolhas importantes

- **Zero CDN:** Bootstrap, jQuery, Moment.js e as fontes vêm do `node_modules` e são servidos localmente em `/vendor/...`. Assim a aplicação funciona normalmente mesmo sem acesso à internet após o build.
- **Bootstrap 5:** A princípio eu ia utilizar o Bootstrap 6. Mas optei pelo Bootstrap 5 por ainda ser a versão mais usada pela galera que curte trabalhar com o Boostrap.
- **Validação dupla com a mesma fonte de verdade:** as regras de validação e os cálculos ficam centralizados em `public/js/regras.js` (em formato UMD), rodando tanto no navegador (antes mesmo de abrir o modal de confirmação) quanto no servidor (antes de gravar no MongoDB).
- **Datas e horários sem surpresas de fuso horário:** as datas são salvas como `YYYY-MM-DD` e os horários como `HH:mm`. O Moment.js faz o parse em modo estrito e em UTC evitando que diferenças de fuso horário desloquem uma data para o dia anterior.
- **Cálculo de dias trabalhados:** a contagem considera os dias de forma inclusiva (admissão e demissão entram na conta - se o funcionário entra e sai no mesmo dia, o resultado é `1 dia`). Quando a data de demissão não é informada o cálculo não é feito e o campo não aparece na tela, exatamente como pedido no desafio.
- **Cálculo de horas por dia:** segue a regra de expediente no mesmo dia e sem intervalos. Se a hora de fim for anterior à de início o sistema avisa claramente e bloqueia a operação; se forem iguais exibe `0 horas`.
- **Ordenação da listagem:** os registros vêm ordenados pela data de admissão da mais antiga para a mais recente usando o nome (em ordem alfabética em português) como critério de desempate.
- **Normalização do nome:** espaços extras nas pontas são removidos e espaços duplicados no meio são reduzidos a um único espaço. Qualquer caractere numérico impede o cadastro ou edição.
- **Resiliência na subida com Docker:** o `docker-compose.yaml` usa `healthcheck` no MongoDB e a conexão em `src/db.js` faz retentativas automáticas antes de falhar garantindo que a aplicação aguarde o banco ficar pronto sem cair na primeira subida.
