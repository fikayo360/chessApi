import { DataTypes } from "sequelize"
import sequelizee from "../postgresConfig.js"
import Users from "./User.js"

const Games = sequelizee.define('Games', {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: false,
        references: { model: Users,key:'username'},
      },
      finalStatus: {
        type: DataTypes.ENUM('ongoing', 
        'draw', 'checkmate','timeout', 'resigned', 'abandoned'),
        defaultValue: 'ongoing',
        allowNull: true,
      },
      whitePlayerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      blackPlayerId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      fen: {
        type: DataTypes.STRING,
        defaultValue: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        allowNull: true,
      },
      winnerId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
},{timestamps:true})

Games.sync().then(() => {
    console.log('Game model created successfully');
})

export default Games