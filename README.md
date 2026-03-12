# Secure WebSocket Ingestion Server

Servidor WebSocket desenvolvido em Node.js para ingestão segura de dados, com validações de origem, filtragem geográfica e controle de conexões.

## 📌 Objetivo

Este projeto demonstra a implementação de um servidor WebSocket com foco em:

* validação de conexões
* filtragem de IP
* geolocalização de clientes
* ingestão estruturada de dados
* logging de eventos

O servidor foi projetado para receber conexões únicas de clientes e registrar dados enviados de forma controlada.

---

## ⚙️ Tecnologias utilizadas

* Node.js
* WebSocket (ws)
* MaxMind GeoIP
* dotenv
* File System (JSON logging)

---

## 🧠 Arquitetura

Fluxo simplificado:

Cliente
⬇
Conexão WebSocket
⬇
Validação de IP
⬇
Geolocalização (MaxMind)
⬇
Filtro de país (Brasil)
⬇
Validação de payload
⬇
Registro em log

---

## 🔒 Segurança e controle

O servidor implementa algumas proteções básicas:

### Conexão descartável

Cada IP pode se conectar apenas uma vez.

Após a conexão inicial, o IP é marcado como banido para evitar múltiplas submissões de dados.

Isso cria um modelo de **conexão descartável**, comum em sistemas de ingestão de eventos.

### Limite de conexões

O servidor limita o número de conexões simultâneas para evitar abuso.

### Filtro geográfico

A aplicação utiliza o banco de dados **MaxMind GeoLite2** para identificar a origem das conexões.

Conexões fora do Brasil são automaticamente rejeitadas.

Essa abordagem também ajuda a reduzir acessos vindos de VPNs ou proxies internacionais.

---

## 📡 Tipos de mensagem suportados

O servidor aceita apenas dois tipos de payload.

### dados

Utilizado para envio de informações estruturadas.

Exemplo:

```json
{
  "type": "dados",
  "message": [
    {
      "caminho": "/rota/exemplo",
      "info": "conteudo"
    }
  ]
}
```

Esses dados são registrados em `dados.json`.

---

### chat

Mensagens simples que recebem confirmação do servidor.

Resposta:

```json
{
  "type": "ack",
  "message": "mensagem recebida com sucesso"
}
```

---

## 📁 Logs

O servidor registra eventos em:

```
log.json
dados.json
```

Eventos registrados:

* conexão
* rejeição
* dados recebidos

---

## 🚀 Como rodar o projeto

### 1. Clonar o repositório

```bash
git clone https://github.com/SEU-USUARIO/NOME-DO-REPOSITORIO.git
```

### 2. Entrar na pasta do projeto

```bash
cd NOME-DO-REPOSITORIO
```

### 3. Instalar as dependências

```bash
npm install
```

### 4. Criar o arquivo `.env`

Crie um arquivo chamado `.env` na raiz do projeto:

```
PORT=3000
```

### 5. Executar o servidor

```bash
node src/server.js
```

Se tudo estiver correto, o terminal exibirá:

```
Servidor rodando na porta: 3000
```
