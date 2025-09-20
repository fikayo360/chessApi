import { createServer } from "http";
import { Server } from "socket.io";
import express from "express";
import Joi from "joi";
import * as bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import sequelizee from "./postgresConfig.js";
import appError from "./appError.js";
import Users from "./models/User.js";
import Moves from "./models/Move.js";
import Games from "./models/Game.js";
import { Chess } from "chess.js";
import cors from 'cors'
import dotenv from 'dotenv';

dotenv.config();

const app = express();
let users = []
const gameRooms = {}

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true 
}))

app.use(express.json())
const httpServer = createServer(app);

sequelizee.authenticate()
.then(() => {
    console.log('Connection successful!')
})
.catch((error) => {
    console.log('Connection failed:', error)
})

//validations 
const signUpSchema = Joi.object({
    username:Joi.string().required(),
    email:Joi.string().email().required(),
    password:Joi.string().required()
})

const loginSchema = Joi.object({
    username:Joi.string().required(),
    password:Joi.string().required()
})

const newGameSchema = Joi.object({
    createdBy:Joi.string().required(),
    finalStatus:Joi.string(),
    whitePlayerId:Joi.string().required(),
    blackPlayerId:Joi.string(),
    fen:Joi.string(),
    winnerId:Joi.string(),
})

const joinGameSchema = Joi.object({
    gameId:Joi.string().required(),
    id:Joi.string().required(),
})
const removeUser = (username) => {
users = users.filter((user) =>
    user.username !== username);
};

const addUser = (username, socketId) => {
const isInServer = users.find(user => user.username === username)
if(isInServer){
    console.log(`${username} already in server`);
    return
}
users.push({ username, socketId })
};

const getUser = (username) => {
return users.find((user) => 
user.username === username);
};

const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true,
    }
});

//middlewares
const authUser = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    console.log(authHeader);
    if (!authHeader || !authHeader.startsWith("Bearer")) {
      return res.status(400).json("no token! access denied");
    }
  
    const tokenData = authHeader.split(" ");
    const token = tokenData[1]; 
    try {
      const payload =  jwt.verify(token, process.env.JWT_SECRET)
      const {jwtPayload} = payload
      console.log(jwtPayload);
      req.user = jwtPayload
      next();
    } catch (error) {
        res.status(400).json("Token expired");
    }
};

const ErrorHandler = (err,req,res,next) => {
      if (err instanceof appError) {
        return res.status(err.statusCode).json({msg:err.message})
      }
    
      return res?.status(500).json({msg:"Something went wrong"});
}

app.use(ErrorHandler)

// auth routes
app.post('/signUp', async(req,res,next) => {
    try{
        const validationResult = signUpSchema.validate(req.body)
        if (validationResult.error) {
            return res.status(400).json(validationResult.error.details[0]);
        }
        const {email,username,password} = validationResult.value;
        const userAlreadyExists = await Users.findOne({where:{username:username}})
        console.log(userAlreadyExists);
        if (userAlreadyExists){
            return res.status(400).json({msg:'already a user'})
        }
        const hashedPassword = bcrypt.hashSync(password, 10)
        const id = uuidv4()
        await Users.create({
            id,username,email,password:hashedPassword });
        return res.status(201).json({msg:'user created successfully'})
    }catch(err){
        return next(err);
    }
})

app.post('/login', async(req,res,next) => {
    try{
        const validationResult = loginSchema.validate(req.body)
        if (validationResult.error) {
            return res.status(400).json(validationResult.error.details[0]);
        }
        const {username,password} = validationResult.value;
        const foundUser = await Users.findOne({where:{username:username}})
        if(!foundUser){
            return res.status(400).json({
                msg: `User ${username} not found`
            })
        }

        if(!bcrypt.compareSync(password,foundUser.password)){
            return res.status(400).json({msg:'wrong password'})
        }

        const {password:foundUserPass,...others} = foundUser
        const {username:UserName,email,id} = others.dataValues
        console.log(UserName,email,id);
        const jwtPayload = {
            username: others.username,
            email:others.email,
            id:others.id
          };
        
        const at = jwt.sign(jwtPayload,process.env.JWT_SECRET,{
            expiresIn:process.env.JWT_LIFETIME
        })
        const user = {UserName,email,id}
        return res.status(200).json({token:at,user})

    }catch(err){
        return next(err);
    }
})

// create new game
app.post('/newGame',authUser,async(req,res,next) => {
    try{
        const validationResult = newGameSchema.validate(req.body)
        if (validationResult.error) {
            return res.status(400).json(validationResult.error.details[0]);
        }
        const { createdBy,whitePlayerId} = validationResult.value;
        const id = uuidv4()
        await Games.create({id,createdBy,whitePlayerId})
        return res.status(201).json({msg:'game created successfully'})
    }catch(err){
        return next(err);
    }
})

// get all games
app.get('/allGames/:createdBy',authUser,async(req,res,next) => {
    const {createdBy} = req.params
    console.log(req.user);
    try{
        const userGames = await Games.findOne({
            where:{
                createdBy:createdBy
            }
        })
        return res.status(200).json(userGames)
    }catch(err){
        return next(err);
    }
})

// get all games 
app.get('/games',authUser,async(req,res,next) => {
    try{
        const allGames = await Games.findAll({})
        return res.status(200).json(allGames)
    }catch(err){
        return next(err);
    }
})

// get game by pk
app.get('/game/:gameId',authUser,async(req,res,next) => {
    const {gameId} = req.params
    console.log(gameId);
    try{
        const allGames = await Games.findOne({
            where:{
                id: gameId
            }
        })
        if(!allGames){
            return res.status(404).json({msg: 'Game not found'})
        }
        return res.status(200).json(allGames)
    }catch(err){
        return next(err);
    }
})

// list of ongoing games
app.get('/ongoingGames',authUser,async(req,res,next) => {
    try{
        const allGames = await Games.findAll({
            where:{
                finalStatus:'ongoing'
            }
        })
        return res.status(200).json(allGames)
    }catch(err){
        return next(err);
    }
})

app.put('/joinGame',authUser,async(req,res,next) => {
    try{
        const validationResult = joinGameSchema.validate(req.body)
        if (validationResult.error) {
            return res.status(400).json(validationResult.error.details[0]);
        }
        const { gameId,id} = validationResult.value;
        const game = await Games.findOne({
            where:{
                 id: gameId
            }
        })

        if (!game) {
            return res.status(404).json({ msg: "Game not found" });
        }

        if (game.whitePlayerId === id) {
            return res.status(200).json({ msg: "You are welcome White player"});
        }

        if(id === game.blackPlayerId){
            return res.status(200).json({msg:'welcome black player'})
        }

        await Games.update(
            {blackPlayerId: id},
            {where: {id:game.id}}
        )

        return res.status(200).json({msg:'congrats you just joined the game'})

    }catch(err){
        return next(err);
    }
})

// get all moves per game 
app.get('/allMoves/:gameId',async(req,res) => {
    const { gameId } = req.params
    try{
        const allGameMoves = await Moves.findAll({
            where:{
                gameId:gameId
            }
        })
        return res.status(200).json(allGameMoves)
    }catch(err){
        return next(err);
    }
})

// socket.io instance and setup
io.on("connection",(socket) => {
    // everything sockets
    socket.on('addUser',(username) => {
        addUser(username,socket.id)
        console.log(users);
    })

    socket.on('getUsers',() => {
       socket.emit('listUsers', users);
    })

    //join room and start game
    socket.on('joinRoom',async({gameId,userId,username}) => {
        const roomName = `game_${gameId}`

        let game = await Games.findByPk(gameId)
        
        if (!game) {
          console.log(`Game with ID ${gameId} not found.`);
          return;
        }
  
        gameRooms[roomName] = {...game.dataValues}
       
       if (game.whitePlayerId !== userId && game.blackPlayerId !== userId) {
        return socket.emit("error", { message: "You are not part of this game" });
      }

       // check if players are ready and they are both in the socket room
       const getRoomSize = (roomName) => {
        const room = io.sockets.adapter.rooms.get(roomName);
      
        if (room) {
          const numberOfClients = room.size; 
          console.log(`There are ${numberOfClients} users in room ${roomName}`);
          return numberOfClients;
        } else {
          console.log(`Room ${roomName} does not exist or has no clients.`);
          return 0;
        }
      };

      socket.join(roomName)
      console.log(`${username} joined game ${roomName}`);

      socket.to(roomName).emit('userJoined', `${username} joined the game`);
      let connectedRoomUsers = getRoomSize(roomName)
      const chess = new Chess(gameRooms[roomName].fen)
      if (connectedRoomUsers >= 2){
         io.to(roomName).emit('startGame','the game starts now')
         io.to(roomName).emit('currentBoard', {
            fen:gameRooms[roomName].fen,
            turn: chess.turn() 
        })
      }
    })

    // make move 
    socket.on('makeMove',async({userId,move,gameId}) => {
        const roomName = `game_${gameId}`
        // get game state
        const game = gameRooms[roomName]

        const chess = new Chess(game.fen)

         // Validate player turn
        const isWhiteTurn = chess.turn() === "w";
        const isPlayerWhite = userId === game.whitePlayerId;
        if ((isWhiteTurn && !isPlayerWhite) || (!isWhiteTurn && isPlayerWhite)) {
            return socket.emit("error", { message: "Not your turn" });
        }

        // Attempt move
        const moveResult = chess.move(move);
        if (!moveResult) return socket.emit("inValidError", { message: "Invalid move" });

        
        // save move to db
        await Moves.create({gameId,
            playerId:userId,
            move:moveResult.san,
            fen:chess.fen()
        })

        // Update DB
        game.fen = chess.fen();
        await Games.update(
            {fen:game.fen},
            {where: {id:game.id}}
         )

        // Broadcast move
        const currentBoard = game.fen
        io.to(roomName).emit('currentBoard', {
            fen: currentBoard,
            turn: chess.turn() 
        })

        // endgame conditions 
        if (chess.in_check()) {
            game.finalStatus = "checkmate";
            game.winnerId = userId;
            await Games.update(
                {finalStatus:"checkmate",winnerId:userId},
                {where: {id:game.id}}
            )
            const gameWinner = await Users.findOne({
                where:{
                     id:userId
                }
            })
            console.log(gameWinner);
            io.to(roomName).emit("gameOver", { message: `Checkmate! ${gameWinner.dataValues.username } won the game` });
          } else if (chess.in_draw()) {
            game.finalStatus = "draw";
            await Games.update(
            {finalStatus:"draw"},
            {where: {id:game.id}}
            )
            io.to(roomName).emit("gameOver", { message: "Game drawn!" });
        }
        else if (chess.in_stalemate()) {
            game.finalStatus = "draw";
            await Games.update(
            {finalStatus:"draw"},
            {where: {id:game.id}}
            )
            io.to(roomName).emit("gameOver", { message: "draw a stalemate occured" });
        }
        else if (chess.insufficient_material()) {
            game.finalStatus ="draw";
            await Games.update(
                {finalStatus:"draw"},
                {where: {id:game.id}}
                )
            io.to(roomName).emit("gameOver", { message: "draw insufficient materials left" });
        }
        else if (chess.in_threefold_repetition()) {
            game.finalStatus = "draw";
            await Games.update(
                {finalStatus:"draw"},
                {where: {id:game.id}}
                )
            io.to(roomName).emit("gameOver", { message: " draw threefold repetition occured " });
        } 

    })

    // leave room
    socket.on('leaveRoom',async({gameId,username}) => {
        const roomName = `game_${gameId}`
        let game = await Games.findByPk(gameId)
        if (!game) {
          console.log(`Game with ID ${gameId} not found.`);
          return;
        }

        socket.leave(roomName)
        console.log(`${username} left game ${roomName}`);
        socket.to(roomName).emit('userLeft', `${username} left the game`);
    })
  
      socket.on('disconnect', (username) => {
        removeUser(username);
        console.log('User disconnected:', socket.id);
    });
})

// server instance 
httpServer.listen(3000,()=> {
    console.log(`listening on ${3000}`);
});
