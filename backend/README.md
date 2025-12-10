docker run --name oppus -e POSTGRES_PASSWORD=1234 -d -p 5432:5432 postgres

para conseguir rodar seed ou migration no sequelize precisa instalar o sequelize cli, usando o seguinte comando

npm install --save-dev sequelize-cli

criar o arquivo de configuração .sequelizerc

e preencher o seguinte

```
const path = require('path');

module.exports = {
  'config': path.resolve('src', 'config', 'config.js'), // Aponta para a configuração do banco
  'models-path': path.resolve('src', 'models'),
  'seeders-path': path.resolve('src', 'seeders'),
  'migrations-path': path.resolve('src', 'migrations')
};
```

e também o arquivo de confkguração do cli config.cjs

```
require('dotenv').config(); // Para ler as variáveis do .env

module.exports = {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    dialect: 'postgres'
  },
  // ... outras configurações para 'test' e 'production'
};
```


comando para gerar arquivo de migração

npx sequelize-cli migration:generate --name "nome do arquivo"

comando para rodar todos os arquivos de migração

npx sequelize-cli db:migrate
npx sequelize-cli db:migrate --env development
npx sequelize-cli db:migrate --env production

comando para gerar arquivo de seed

npx sequelize-cli seed:generate --name "nome do arquivo de seed"

comando para executar a seed

1. Desfaz todos os seeds
npx sequelize-cli db:seed:undo:all

2. Rodar migration um por um
npx sequelize-cli db:seed --seed 20251015175516-admin-user 

3. Roda todas as migrations
npx sequelize-cli db:seed:all
npx sequelize-cli db:seed:all --env development
npx sequelize-cli db:seed:all --env production