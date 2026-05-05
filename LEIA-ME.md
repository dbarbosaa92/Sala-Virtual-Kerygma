# Sala Virtual Kerygma - Guia de Instalação

## 📋 Descrição do Projeto

Este é um sistema de **plataforma de e-learning** (sala de aula virtual) desenvolvido com Node.js, Express e MySQL. O projeto utiliza um padrão arquitetural **MVC (Model-View-Controller)** e possui funcionalidades de autenticação, gerenciamento de cursos, aulas, avaliações e boletins.

---

## 🔧 Requisitos Mínimos

Antes de começar, certifique-se de ter instalado no seu computador:

### 1. **Node.js** (v14 ou superior)
   - Download: https://nodejs.org/
   - Inclui automaticamente o **npm** (gerenciador de pacotes)
   - Para verificar se está instalado, abra o terminal e execute:
     ```bash
     node --version
     npm --version
     ```

### 2. **MySQL Server** (v5.7 ou superior)
   - Download: https://www.mysql.com/downloads/
   - Alternativa simplificada: **XAMPP** (inclui Apache, MySQL e PHP)
     - Download: https://www.apachefriends.org/
   - **O MySQL deve estar rodando** quando você iniciar a aplicação

### 3. **Git** (opcional, mas recomendado)
   - Download: https://git-scm.com/
   - Útil para controlar versões do código

### 4. **Um Editor de Código** (recomendado)
   - Visual Studio Code: https://code.visualstudio.com/
   - Sublime Text, WebStorm ou similar também funcionam

---

## 📦 Dependências do Projeto

Todas as dependências estão listadas no arquivo `package.json`. As principais são:

- **express**: Framework web
- **mysql2**: Driver para conectar ao MySQL
- **sequelize**: ORM (mapeador relacional de objetos)
- **passport**: Autenticação de usuários
- **express-handlebars**: Motor de templates (renderização HTML)
- **multer**: Upload de arquivos
- **bcryptjs**: Criptografia de senhas
- **nodemon**: Ferramente de desenvolvimento (reinicia servidor automaticamente)
- **dotenv**: Gerenciamento de variáveis de ambiente

---

## 🚀 Passo a Passo para Abrir e Executar

### **Passo 1: Preparar o Banco de Dados MySQL**

1. **Inicie o MySQL:**
   - Se usou XAMPP: Abra o painel de controle e clique em "Start" no MySQL
   - Se instalou direto: O MySQL iniciará como serviço do Windows

2. **Conecte ao MySQL:**
   - Abra um terminal/PowerShell
   - Execute:
     ```bash
     mysql -u root -p
     ```
   - Pressione Enter quando pedir senha (padrão é vazio no XAMPP)

3. **Importe o esquema do banco:**
   - Dentro do MySQL, execute:
     ```sql
     SOURCE "C:\caminho\para\Sala Virtual Kerygma\schema.sql";
     ```
   - Ou copie e cole o conteúdo do arquivo `schema.sql`

4. **Saia do MySQL:**
   ```bash
   exit;
   ```

### **Passo 2: Configurar Variáveis de Ambiente**

1. Na pasta raiz do projeto, crie um arquivo chamado **`.env`** (não esqueça do ponto inicial)

2. Adicione as seguintes linhas ao arquivo `.env`:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=elearning
   NODE_ENV=development
   PORT=3000
   SESSION_SECRET=sua_chave_secreta_aqui_mude_para_algo_seguro
   ```

   **⚠️ IMPORTANTE:**
   - `DB_PASSWORD`: Deixe vazio se usando XAMPP sem senha. Se definiu senha, coloque aqui.
   - `SESSION_SECRET`: Troque para uma string aleatória mais segura em produção
   - `PORT`: A porta padrão é 3000, pode mudar se necessário

### **Passo 3: Instalar Dependências do Node.js**

1. Abra terminal/PowerShell na pasta do projeto

2. Execute:
   ```bash
   npm install
   ```

   Isto irá:
   - Baixar todos os pacotes listados no `package.json`
   - Criar a pasta `node_modules/`
   - Isso pode levar 1-2 minutos dependendo da sua internet

### **Passo 4: Executar o Servidor**

**Para desenvolvimento:**
```bash
npm run dev
```

**Para produção:**
```bash
npm start
```

Você verá algo como:
```
Servidor rodando na porta 3000
Sequelize conectado ao banco de dados
```

### **Passo 5: Acessar a Aplicação**

Abra seu navegador (Chrome, Firefox, Edge, etc.) e vá para:
```
http://localhost:3000
```

---

## 📁 Estrutura do Projeto

```
Sala Virtual Kerygma/
├── server.js                    # Arquivo principal da aplicação
├── package.json                 # Dependências do projeto
├── schema.sql                   # Scripts de criação do banco de dados
├── .env                         # Variáveis de ambiente (CRIAR)
│
├── config/
│   └── db.js                    # Configuração do MySQL
│
├── models/
│   └── index.js                 # Modelos Sequelize (User, Course, Lesson, etc)
│
├── controllers/
│   ├── adminController.js       # Lógica de admin
│   ├── courseController.js      # Lógica de cursos
│   ├── examController.js        # Lógica de provas
│   └── ...                      # Outros controladores
│
├── routes/
│   └── index.js                 # Definição de rotas
│
├── middleware/
│   ├── authMiddleware.js        # Verificação de autenticação
│   └── uploadMiddleware.js      # Upload de arquivos
│
├── views/
│   ├── login.handlebars         # Página de login
│   ├── dashboard.handlebars     # Dashboard
│   └── ...                      # Outras views
│
└── public/
    ├── css/                     # Estilos CSS
    ├── js/                      # JavaScript do frontend
    └── images/                  # Imagens
```

---

## 🔑 Funcionalidades Principais

- ✅ **Autenticação**: Login com CPF e senha
- ✅ **Cursos**: Criar e gerenciar cursos
- ✅ **Aulas**: Upload de vídeos e conteúdo
- ✅ **Anexos**: Download de materiais das aulas
- ✅ **Provas**: Criar e responder questionários
- ✅ **Boletim**: Notas e histórico de notas
- ✅ **Admin**: Painel administrativo
- ✅ **Upload**: Envio de arquivos

---

## 🐛 Troubleshooting (Problemas Comuns)

### **Erro: "Cannot find module 'express'"**
→ Execute `npm install` novamente

### **Erro: "ECONNREFUSED 127.0.0.1:3306"**
→ MySQL não está rodando. Inicie o MySQL no XAMPP ou serviços do Windows

### **Erro: "Access denied for user 'root'"**
→ Verifique `DB_PASSWORD` no arquivo `.env`. Deve corresponder à sua senha MySQL

### **Erro: "Port 3000 is already in use"**
→ Mude `PORT` no `.env` para outro número (ex: 3001), ou feche a aplicação anterior

### **Página branca ou erro 404**
→ Certifique-se que:
   - MySQL está rodando
   - `.env` está corretamente configurado
   - `npm install` foi executado
   - O servidor está rodando (você vê mensagem no terminal)

---

## 💾 Scripts Úteis do npm

```bash
# Iniciar em modo desenvolvimento (com auto-reload)
npm run dev

# Iniciar em modo produção
npm start

# Listar pacotes instalados
npm list

# Atualizar pacotes
npm update
```

---

## 🔐 Notas de Segurança

⚠️ **Antes de usar em produção:**

1. Troque `SESSION_SECRET` por uma string segura e aleatória
2. Configure `NODE_ENV=production` no `.env`
3. Use uma senha forte para o usuário MySQL
4. Configure SSL/HTTPS
5. Implemente validação adicional de entrada de dados
6. Não compartilhe o arquivo `.env` em repositórios públicos

---

## 📞 Suporte e Dúvidas

Se encontrar problemas:

1. Verifique se todos os requisitos estão instalados
2. Consulte o terminal para mensagens de erro específicas
3. Certifique-se de que MySQL está rodando
4. Verifique as configurações no `.env`
5. Tente em um novo terminal/PowerShell

---

## 📚 Recursos Úteis

- [Documentação Node.js](https://nodejs.org/docs/)
- [Documentação Express](https://expressjs.com/)
- [Documentação Sequelize](https://sequelize.org/)
- [Documentação MySQL](https://dev.mysql.com/doc/)

---

**Versão**: 1.0.3  
**Atualizado**: 2026
