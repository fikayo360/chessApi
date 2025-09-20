import { Sequelize } from 'sequelize';

const sequelizee = new Sequelize(
    'postgresql://fikayo:5W9cnkvHqXLRi2k7aKuDSyo84xfZVtLV@dpg-cumq0flumphs73erc1m0-a.oregon-postgres.render.com/chess_db_igfp',
    {
      dialect: 'postgres',
      protocol: 'postgres',
      dialectOptions: {
        ssl: {
          require: true,
        },
      },
      logging: console.log,
    },
  )
  

  
  export default sequelizee