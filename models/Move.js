import { DataTypes } from "sequelize"
import sequelizee from "../postgresConfig.js"
import Games from "./Game.js"

const Moves = sequelizee.define('Moves',{
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      gameId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: Games},
      },
      playerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      move: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      fen: {
        type: DataTypes.STRING,
        allowNull: false,
      }
      
},{timestamps:true})

Moves.sync().then(() => {
    console.log('Moves model created successfully');
})

export default Moves