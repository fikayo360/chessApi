const { Sequelize, DataTypes } = require('sequelize');
const sequelize = new Sequelize('chess_db', 'username', 'password', { dialect: 'postgres' });


const User = sequelize.define('Game', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    username: { type: DataTypes.STRING, allowNull: false, unique: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
}, { timestamps: true });

const Game = sequelize.define('Game', {
  id: {
    type: DataTypes.UUID,
    defaultValue: Sequelize.UUIDV4,
    primaryKey: true,
  },
  createdBy: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  finalStatus: {
    type: DataTypes.ENUM('ongoing', 'checkmate', 'draw', 'resignation', 'timeout'),
    defaultValue: 'ongoing',
  },
  currentTurn: {
    type: DataTypes.ENUM('white', 'black'),
    defaultValue: 'white',
  },
  boardState: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [
      ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
      ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
      ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
    ],
  }
}, { timestamps: true });

module.exports = Game;


const Player = sequelize.define('Player', {
    id: {
      type: DataTypes.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
    },
    gameId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Games',
        key: 'id',
      },
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    color: {
      type: DataTypes.ENUM('white', 'black'),
      allowNull: false,
    },
  }, { timestamps: true });
  
  Game.hasMany(Player, { foreignKey: 'gameId' });
  Player.belongsTo(Game, { foreignKey: 'gameId' });
  
  module.exports = Player;


  const Move = sequelize.define('Move', {
    id: {
      type: DataTypes.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
    },
    gameId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Games',
        key: 'id',
      },
    },
    playerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Players',
        key: 'id',
      },
    },
    fromPosition: {
      type: DataTypes.STRING, // e.g., "e2"
      allowNull: false,
    },
    toPosition: {
      type: DataTypes.STRING, // e.g., "e4"
      allowNull: false,
    },
    pieceMoved: {
      type: DataTypes.STRING, // e.g., "P" (Pawn), "K" (King)
      allowNull: false,
    },
    pieceCaptured: {
      type: DataTypes.STRING, // e.g., "Q" (Queen), or NULL if no capture
      allowNull: true,
    },
  }, { timestamps: true });
  
  Game.hasMany(Move, { foreignKey: 'gameId' });
  Move.belongsTo(Game, { foreignKey: 'gameId' });
  
  Player.hasMany(Move, { foreignKey: 'playerId' });
  Move.belongsTo(Player, { foreignKey: 'playerId' });
  
  module.exports = Move;