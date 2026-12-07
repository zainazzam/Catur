(function(root){
'use strict';

const GLYPH = {K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const PIECE_VAL = {p:100,n:320,b:330,r:500,q:900,k:20000};
const CAP_VAL = {q:9,r:5,b:3,n:3,p:1};
const FILES = ['a','b','c','d','e','f','g','h'];
const ROOM_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const ROOM_PREFIX = 'ruangcatur-';

// Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
const PST = {
  p: [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [ 5,  5, 10, 27, 27, 10,  5,  5],
    [ 0,  0,  0, 24, 24,  0,  0,  0],
    [ 5, -5,-10,  0,  0,-10, -5,  5],
    [ 5, 10, 10,-22,-22, 10, 10,  5],
    [ 0,  0,  0,  0,  0,  0,  0,  0]
  ],
  n: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  b: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  8, 12, 12,  8,  0,-10],
    [-10,  6,  6, 12, 12,  6,  6,-10],
    [-10,  0, 10, 12, 12, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  r: [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [ 6, 12, 12, 12, 12, 12, 12,  6],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [ 0,  0,  0,  6,  6,  0,  0,  0]
  ],
  q: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  kMid: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 32, 10,  0,  0, 10, 32, 20]
  ],
  kEnd: [
    [-50,-40,-30,-20,-20,-30,-40,-50],
    [-30,-20,-10,  0,  0,-10,-20,-30],
    [-30,-10, 20, 30, 30, 20,-10,-30],
    [-30,-10, 30, 40, 40, 30,-10,-30],
    [-30,-10, 30, 40, 40, 30,-10,-30],
    [-30,-10, 20, 30, 30, 20,-10,-30],
    [-30,-30,  0,  0,  0,  0,-30,-30],
    [-50,-30,-30,-30,-30,-30,-30,-50]
  ]
};

function initialBoard(){
  return [
    ['r','n','b','q','k','b','n','r'],
    Array(8).fill('p'),
    Array(8).fill(''),
    Array(8).fill(''),
    Array(8).fill(''),
    Array(8).fill(''),
    Array(8).fill('P'),
    ['R','N','B','Q','K','B','N','R']
  ];
}

function sideOf(p){return p ? (p === p.toUpperCase() ? 'w' : 'b') : null}
function inside(r,c){return r>=0 && r<8 && c>=0 && c<8}
function sqName(r,c){return FILES[c] + (8 - r)}

function cloneBoard(b){return b.map(row => row.slice())}

function cloneState(st){
  return {
    board: cloneBoard(st.board),
    turn: st.turn,
    castling: {wK:st.castling.wK,wQ:st.castling.wQ,bK:st.castling.bK,bQ:st.castling.bQ},
    ep: st.ep ? [st.ep[0], st.ep[1]] : null,
    halfmove: st.halfmove,
    fullmove: st.fullmove,
    last: st.last ? st.last.slice() : null,
    posCounts: Object.assign({}, st.posCounts),
    status: st.status,
    winner: st.winner,
    inCheckSide: st.inCheckSide
  };
}

function effectiveEpKey(st){
  if(!st.ep) return '-';
  const [er, ec] = st.ep;
  const pawnChar = st.turn === 'w' ? 'P' : 'p';
  const pawnRow = st.turn === 'w' ? er + 1 : er - 1;
  for(const dc of [-1, 1]){
    const pc = ec + dc;
    if(inside(pawnRow, pc) && st.board[pawnRow][pc] === pawnChar){
      const test = applyRawMove(st, {sr:pawnRow, sc:pc, tr:er, tc:ec, special:'ep'}, 'Q');
      if(!inCheck(test.board, st.turn)) return sqName(er, ec);
    }
  }
  return '-';
}

function positionKey(st, includeEp = true){
  const rows = st.board.map(r => r.map(x => x || '.').join('')).join('/');
  const cas = (st.castling.wK?'K':'') + (st.castling.wQ?'Q':'') + (st.castling.bK?'k':'') + (st.castling.bQ?'q':'') || '-';
  const ep = includeEp ? effectiveEpKey(st) : '-';
  return `${rows} ${st.turn} ${cas} ${ep}`;
}

function createInitialState(){
  const st = {
    board: initialBoard(),
    turn: 'w',
    castling: {wK:true,wQ:true,bK:true,bQ:true},
    ep: null,
    halfmove: 0,
    fullmove: 1,
    last: null,
    posCounts: {},
    status: 'playing',
    winner: null,
    inCheckSide: null
  };
  st.posCounts[positionKey(st)] = 1;
  return st;
}

function findKing(board, side){
  const target = side === 'w' ? 'K' : 'k';
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(board[r][c]===target)return [r,c];
  return null;
}

function isSquareAttacked(board, r, c, bySide){
  const pRow = bySide === 'w' ? r + 1 : r - 1;
  const pawnChar = bySide === 'w' ? 'P' : 'p';
  if(inside(pRow, c-1) && board[pRow][c-1] === pawnChar) return true;
  if(inside(pRow, c+1) && board[pRow][c+1] === pawnChar) return true;

  const knightChar = bySide === 'w' ? 'N' : 'n';
  const kJumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  for(let i=0;i<8;i++){
    const rr = r + kJumps[i][0], cc = c + kJumps[i][1];
    if(inside(rr,cc) && board[rr][cc] === knightChar) return true;
  }

  const kingChar = bySide === 'w' ? 'K' : 'k';
  for(let dr=-1;dr<=1;dr++){
    for(let dc=-1;dc<=1;dc++){
      if(!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if(inside(rr,cc) && board[rr][cc] === kingChar) return true;
    }
  }

  const ortho = [[1,0],[-1,0],[0,1],[0,-1]];
  const rq1 = bySide === 'w' ? 'R' : 'r';
  const rq2 = bySide === 'w' ? 'Q' : 'q';
  for(let i=0;i<4;i++){
    let rr = r + ortho[i][0], cc = c + ortho[i][1];
    while(inside(rr,cc)){
      const p = board[rr][cc];
      if(p){
        if(p === rq1 || p === rq2) return true;
        break;
      }
      rr += ortho[i][0]; cc += ortho[i][1];
    }
  }

  const diag = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const bq1 = bySide === 'w' ? 'B' : 'b';
  for(let i=0;i<4;i++){
    let rr = r + diag[i][0], cc = c + diag[i][1];
    while(inside(rr,cc)){
      const p = board[rr][cc];
      if(p){
        if(p === bq1 || p === rq2) return true;
        break;
      }
      rr += diag[i][0]; cc += diag[i][1];
    }
  }
  return false;
}

function inCheck(board, side){
  const kp = findKing(board, side);
  if(!kp) return false;
  return isSquareAttacked(board, kp[0], kp[1], side === 'w' ? 'b' : 'w');
}

function pseudoMovesFor(st, r, c){
  const b = st.board;
  const p = b[r][c];
  if(!p) return [];
  const s = sideOf(p);
  const kind = p.toLowerCase();
  const out = [];

  if(kind === 'p'){
    const dir = s === 'w' ? -1 : 1;
    const startRow = s === 'w' ? 6 : 1;
    const promoRow = s === 'w' ? 0 : 7;
    if(inside(r + dir, c) && !b[r + dir][c]){
      out.push({sr:r, sc:c, tr:r+dir, tc:c, special: (r + dir === promoRow ? 'promo' : null)});
      if(r === startRow && !b[r + 2*dir][c]){
        out.push({sr:r, sc:c, tr:r + 2*dir, tc:c, special:'double'});
      }
    }
    for(const dc of [-1, 1]){
      const tr = r + dir, tc = c + dc;
      if(!inside(tr, tc)) continue;
      const target = b[tr][tc];
      if(target && sideOf(target) !== s){
        out.push({sr:r, sc:c, tr, tc, special:(tr === promoRow ? 'promo' : null)});
      } else if(st.ep && st.ep[0] === tr && st.ep[1] === tc){
        out.push({sr:r, sc:c, tr, tc, special:'ep'});
      }
    }
    return out;
  }

  const pushIfValid = (tr, tc) => {
    if(!inside(tr, tc)) return false;
    const q = b[tr][tc];
    if(q && sideOf(q) === s) return false;
    out.push({sr:r, sc:c, tr, tc, special:null});
    return !q;
  };

  if(kind === 'n'){
    const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for(let i=0;i<8;i++) pushIfValid(r+jumps[i][0], c+jumps[i][1]);
    return out;
  }

  if(kind === 'k'){
    for(let dr=-1;dr<=1;dr++){
      for(let dc=-1;dc<=1;dc++){
        if(dr || dc) pushIfValid(r+dr, c+dc);
      }
    }
    const enemy = s === 'w' ? 'b' : 'w';
    const homeRow = s === 'w' ? 7 : 0;
    const rookChar = s === 'w' ? 'R' : 'r';
    if(r === homeRow && c === 4 && !inCheck(b, s)){
      if((s === 'w' ? st.castling.wK : st.castling.bK) && b[homeRow][7] === rookChar && !b[homeRow][5] && !b[homeRow][6]){
        if(!isSquareAttacked(b, homeRow, 5, enemy) && !isSquareAttacked(b, homeRow, 6, enemy)){
          out.push({sr:homeRow, sc:4, tr:homeRow, tc:6, special:'castle-k'});
        }
      }
      if((s === 'w' ? st.castling.wQ : st.castling.bQ) && b[homeRow][0] === rookChar && !b[homeRow][1] && !b[homeRow][2] && !b[homeRow][3]){
        if(!isSquareAttacked(b, homeRow, 3, enemy) && !isSquareAttacked(b, homeRow, 2, enemy)){
          out.push({sr:homeRow, sc:4, tr:homeRow, tc:2, special:'castle-q'});
        }
      }
    }
    return out;
  }

  const dirs = [];
  if(kind === 'r' || kind === 'q') dirs.push([1,0],[-1,0],[0,1],[0,-1]);
  if(kind === 'b' || kind === 'q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
  for(let i=0;i<dirs.length;i++){
    let rr = r + dirs[i][0], cc = c + dirs[i][1];
    while(inside(rr, cc)){
      if(!pushIfValid(rr, cc)) break;
      rr += dirs[i][0]; cc += dirs[i][1];
    }
  }
  return out;
}

function applyRawMove(st, move, promoPiece = 'Q'){
  const board = cloneBoard(st.board);
  const s = st.turn;
  const moved = board[move.sr][move.sc];
  let captured = board[move.tr][move.tc];

  board[move.sr][move.sc] = '';
  if(move.special === 'ep'){
    captured = board[move.sr][move.tc];
    board[move.sr][move.tc] = '';
  }

  let placed = moved;
  if(move.special === 'promo'){
    const p = (promoPiece || 'Q').toUpperCase();
    const valid = 'QRBN'.includes(p) ? p : 'Q';
    placed = s === 'w' ? valid : valid.toLowerCase();
  }
  board[move.tr][move.tc] = placed;

  if(move.special === 'castle-k'){
    board[move.sr][5] = board[move.sr][7];
    board[move.sr][7] = '';
  } else if(move.special === 'castle-q'){
    board[move.sr][3] = board[move.sr][0];
    board[move.sr][0] = '';
  }

  const castling = {wK:st.castling.wK,wQ:st.castling.wQ,bK:st.castling.bK,bQ:st.castling.bQ};
  if(moved === 'K'){castling.wK = false; castling.wQ = false;}
  if(moved === 'k'){castling.bK = false; castling.bQ = false;}
  if(move.sr === 7 && move.sc === 7 || move.tr === 7 && move.tc === 7) castling.wK = false;
  if(move.sr === 7 && move.sc === 0 || move.tr === 7 && move.tc === 0) castling.wQ = false;
  if(move.sr === 0 && move.sc === 7 || move.tr === 0 && move.tc === 7) castling.bK = false;
  if(move.sr === 0 && move.sc === 0 || move.tr === 0 && move.tc === 0) castling.bQ = false;

  const ep = move.special === 'double' ? [(move.sr + move.tr) >> 1, move.sc] : null;
  const nextTurn = s === 'w' ? 'b' : 'w';
  const halfmove = (moved.toLowerCase() === 'p' || captured) ? 0 : st.halfmove + 1;
  const fullmove = s === 'b' ? st.fullmove + 1 : st.fullmove;

  return {
    board,
    turn: nextTurn,
    castling,
    ep,
    halfmove,
    fullmove,
    last: [move.sr, move.sc, move.tr, move.tc],
    posCounts: st.posCounts,
    status: 'playing',
    winner: null,
    inCheckSide: null,
    _captured: captured
  };
}

function legalMovesFor(st, r, c){
  const p = st.board[r][c];
  if(!p || sideOf(p) !== st.turn) return [];
  const pseudo = pseudoMovesFor(st, r, c);
  const out = [];
  for(let i=0;i<pseudo.length;i++){
    const m = pseudo[i];
    const next = applyRawMove(st, m, 'Q');
    if(!inCheck(next.board, st.turn)) out.push(m);
  }
  return out;
}

function allLegalMoves(st){
  const out = [];
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p = st.board[r][c];
      if(p && sideOf(p) === st.turn){
        const ms = legalMovesFor(st, r, c);
        for(let i=0;i<ms.length;i++) out.push(ms[i]);
      }
    }
  }
  return out;
}

function isInsufficientMaterial(board){
  const minors = [];
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p = board[r][c];
      if(!p) continue;
      const k = p.toLowerCase();
      if(k === 'p' || k === 'r' || k === 'q') return false;
      if(k === 'b' || k === 'n') minors.push({k, s:sideOf(p), color:(r+c)%2});
    }
  }
  if(minors.length <= 1) return true;
  if(minors.length === 2){
    if(minors[0].k === 'b' && minors[1].k === 'b' && minors[0].s !== minors[1].s && minors[0].color === minors[1].color){
      return true;
    }
  }
  return false;
}

function hasMatingMaterial(board, side){
  let knights = 0, bishops = 0;
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p = board[r][c];
      if(!p || sideOf(p) !== side) continue;
      const k = p.toLowerCase();
      if(k === 'q' || k === 'r' || k === 'p') return true;
      if(k === 'n') knights++;
      if(k === 'b') bishops++;
    }
  }
  if(bishops >= 2 || (bishops >= 1 && knights >= 1) || knights >= 2) return true;
  if(bishops === 1 || knights === 1){
    const opp = side === 'w' ? 'b' : 'w';
    for(let r=0;r<8;r++){
      for(let c=0;c<8;c++){
        const p = board[r][c];
        if(p && sideOf(p) === opp && p.toLowerCase() !== 'k') return true;
      }
    }
  }
  return false;
}

function evaluateStatus(st){
  const check = inCheck(st.board, st.turn);
  st.inCheckSide = check ? st.turn : null;
  const moves = allLegalMoves(st);
  if(moves.length === 0){
    if(check){
      st.status = 'checkmate';
      st.winner = st.turn === 'w' ? 'b' : 'w';
    } else {
      st.status = 'stalemate';
      st.winner = 'draw';
    }
    return st;
  }
  if(isInsufficientMaterial(st.board)){
    st.status = 'insufficient';
    st.winner = 'draw';
    return st;
  }
  const key = positionKey(st);
  if((st.posCounts[key] || 0) >= 3){
    st.status = 'threefold';
    st.winner = 'draw';
    return st;
  }
  if(st.halfmove >= 100){
    st.status = 'fifty-move';
    st.winner = 'draw';
    return st;
  }
  st.status = 'playing';
  st.winner = null;
  return st;
}

function applyMoveToState(st, move, promoPiece = 'Q', evaluateTerminal = true){
  const next = applyRawMove(st, move, promoPiece);
  const prevCounts = Object.assign({}, st.posCounts);
  const key = positionKey(next);
  prevCounts[key] = (prevCounts[key] || 0) + 1;
  next.posCounts = prevCounts;
  if(evaluateTerminal){
    evaluateStatus(next);
  } else {
    next.inCheckSide = inCheck(next.board, next.turn) ? next.turn : null;
  }
  return next;
}

function formatSAN(prevSt, move, nextSt, promoPiece = 'Q'){
  const suffix = nextSt.status === 'checkmate' ? '#' : (nextSt.inCheckSide ? '+' : '');
  if(move.special === 'castle-k') return 'O-O' + suffix;
  if(move.special === 'castle-q') return 'O-O-O' + suffix;
  const moved = prevSt.board[move.sr][move.sc];
  const kind = moved.toLowerCase();
  const isCap = !!prevSt.board[move.tr][move.tc] || move.special === 'ep';
  const dest = sqName(move.tr, move.tc);
  if(kind === 'p'){
    let base = isCap ? `${FILES[move.sc]}×${dest}` : dest;
    if(move.special === 'promo'){
      const p = (promoPiece || 'Q').toUpperCase();
      base += '=' + GLYPH[prevSt.turn === 'w' ? p : p.toLowerCase()];
    }
    return base + suffix;
  }
  let needFile = false, needRank = false, ambig = false;
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      if((r !== move.sr || c !== move.sc) && prevSt.board[r][c] === moved){
        const others = legalMovesFor(prevSt, r, c);
        if(others.some(m => m.tr === move.tr && m.tc === move.tc)){
          ambig = true;
          if(c === move.sc) needRank = true; else needFile = true;
        }
      }
    }
  }
  const dis = ambig ? (needFile ? FILES[move.sc] : '') + (needRank ? String(8 - move.sr) : '') : '';
  return GLYPH[moved] + dis + (isCap ? '×' : '') + dest + suffix;
}

function toFEN(st){
  const rows = st.board.map(row => {
    let s = '', empty = 0;
    for(const c of row){
      if(!c) empty++;
      else { if(empty){s += empty; empty = 0;} s += c; }
    }
    if(empty) s += empty;
    return s;
  }).join('/');
  const cas = (st.castling.wK?'K':'') + (st.castling.wQ?'Q':'') + (st.castling.bK?'k':'') + (st.castling.bQ?'q':'') || '-';
  const ep = st.ep ? sqName(st.ep[0], st.ep[1]) : '-';
  return `${rows} ${st.turn} ${cas} ${ep} ${st.halfmove} ${st.fullmove}`;
}

function toPGN(historyList, finalState){
  const lines = [
    '[Event "Ruang Catur"]',
    `[Date "${new Date().toISOString().slice(0,10)}"]`,
    '[White "Putih"]',
    '[Black "Hitam"]'
  ];
  let result = '*';
  if(finalState.winner === 'w') result = '1-0';
  else if(finalState.winner === 'b') result = '0-1';
  else if(finalState.winner === 'draw') result = '1/2-1/2';
  lines.push(`[Result "${result}"]`, '');
  const movesText = [];
  for(let i=0;i<historyList.length;i+=2){
    const w = historyList[i].san;
    const b = historyList[i+1] ? ' ' + historyList[i+1].san : '';
    movesText.push(`${i/2 + 1}. ${w}${b}`);
  }
  lines.push(movesText.join(' ') + (movesText.length ? ' ' : '') + result);
  return lines.join('\n');
}

function getCapturedPieces(board){
  const start = {P:8,N:2,B:2,R:2,Q:1,p:8,n:2,b:2,r:2,q:1};
  const onBoard = {};
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p = board[r][c];
      if(p) onBoard[p] = (onBoard[p] || 0) + 1;
    }
  }
  const order = ['q','r','b','n','p'];
  const capturedByWhite = [];
  const capturedByBlack = [];
  let wMat = 0, bMat = 0;
  for(const k of order){
    const bk = k, wk = k.toUpperCase();
    const bMissing = Math.max(0, start[bk] - (onBoard[bk] || 0));
    const wMissing = Math.max(0, start[wk] - (onBoard[wk] || 0));
    for(let i=0;i<bMissing;i++) capturedByWhite.push(bk);
    for(let i=0;i<wMissing;i++) capturedByBlack.push(wk);
    wMat += (onBoard[wk] || 0) * CAP_VAL[k];
    bMat += (onBoard[bk] || 0) * CAP_VAL[k];
  }
  return {
    w: capturedByWhite,
    b: capturedByBlack,
    wAdv: Math.max(0, wMat - bMat),
    bAdv: Math.max(0, bMat - wMat)
  };
}

// ==================== CHESS AI (MINIMAX + ALPHA-BETA + QUIESCENCE) ====================
function evaluateBoard(st){
  const b = st.board;
  let score = 0;
  let wBishops = 0, bBishops = 0;
  let wNonPawn = 0, bNonPawn = 0;
  let wKing = null, bKing = null;

  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p = b[r][c];
      if(!p) continue;
      const isW = p === p.toUpperCase();
      const k = p.toLowerCase();
      if(k === 'k'){
        if(isW) wKing = [r,c]; else bKing = [r,c];
        continue;
      }
      const val = PIECE_VAL[k];
      const pstRow = isW ? r : 7 - r;
      const pstVal = PST[k][pstRow][c];
      if(isW){
        score += val + pstVal;
        if(k === 'b') wBishops++;
        if(k !== 'p') wNonPawn += val;
      } else {
        score -= val + pstVal;
        if(k === 'b') bBishops++;
        if(k !== 'p') bNonPawn += val;
      }
    }
  }
  if(wBishops >= 2) score += 30;
  if(bBishops >= 2) score -= 30;

  const isEndgame = wNonPawn <= 1300 && bNonPawn <= 1300;
  const kTable = isEndgame ? PST.kEnd : PST.kMid;
  if(wKing) score += kTable[wKing[0]][wKing[1]];
  if(bKing) score -= kTable[7 - bKing[0]][bKing[1]];

  return st.turn === 'w' ? score : -score;
}

function scoreMoveOrder(st, m){
  let s = 0;
  const target = st.board[m.tr][m.tc];
  const attacker = st.board[m.sr][m.sc];
  if(target){
    s += 10 * PIECE_VAL[target.toLowerCase()] - PIECE_VAL[attacker.toLowerCase()] + 1000;
  } else if(m.special === 'ep'){
    s += 1000;
  }
  if(m.special === 'promo') s += 850;
  if(m.special === 'castle-k' || m.special === 'castle-q') s += 60;
  if((m.tr === 3 || m.tr === 4) && (m.tc === 3 || m.tc === 4)) s += 20;
  return s;
}

function getOrderedMoves(st, capturesOnly = false){
  const moves = [];
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p = st.board[r][c];
      if(!p || sideOf(p) !== st.turn) continue;
      const legal = legalMovesFor(st, r, c);
      for(let i=0;i<legal.length;i++){
        const m = legal[i];
        if(capturesOnly && !st.board[m.tr][m.tc] && m.special !== 'ep' && m.special !== 'promo') continue;
        moves.push(m);
      }
    }
  }
  moves.sort((a, b) => scoreMoveOrder(st, b) - scoreMoveOrder(st, a));
  return moves;
}

let aiNodes = 0;

function quiesce(st, alpha, beta, qDepth, deadline){
  const standPat = evaluateBoard(st);
  if(qDepth <= 0 || ((++aiNodes & 127) === 0 && deadline && performance.now() > deadline)) return standPat;
  if(standPat >= beta) return beta;
  if(alpha < standPat) alpha = standPat;

  const tactical = getOrderedMoves(st, true);
  for(let i=0;i<tactical.length;i++){
    const m = tactical[i];
    const next = applyRawMove(st, m, 'Q');
    const score = -quiesce(next, -beta, -alpha, qDepth - 1, deadline);
    if(score >= beta) return beta;
    if(score > alpha) alpha = score;
  }
  return alpha;
}

function alphaBeta(st, depth, alpha, beta, useQuiesce, deadline, ply = 0){
  if((++aiNodes & 127) === 0 && deadline && performance.now() > deadline) return {score: evaluateBoard(st), aborted:true};

  const moves = getOrderedMoves(st, false);
  if(moves.length === 0){
    if(inCheck(st.board, st.turn)) return {score: -100000 + ply * 50, aborted:false};
    return {score: 0, aborted:false};
  }
  if(depth <= 0){
    return {
      score: useQuiesce ? quiesce(st, alpha, beta, 3, deadline) : evaluateBoard(st),
      aborted: false
    };
  }

  let bestScore = -Infinity;
  for(let i=0;i<moves.length;i++){
    const next = applyRawMove(st, moves[i], 'Q');
    const res = alphaBeta(next, depth - 1, -beta, -alpha, useQuiesce, deadline, ply + 1);
    if(res.aborted) return {score: bestScore === -Infinity ? evaluateBoard(st) : bestScore, aborted:true};
    const val = -res.score;
    if(val > bestScore) bestScore = val;
    if(val > alpha) alpha = val;
    if(alpha >= beta) break;
  }
  return {score: bestScore, aborted:false};
}

function chooseAIMove(st, difficulty = 'medium'){
  aiNodes = 0;
  const moves = getOrderedMoves(st, false);
  if(!moves.length) return null;
  if(moves.length === 1) return {move: moves[0], promo: 'Q'};
  const smallScreen = typeof window !== 'undefined' && window.innerWidth <= 820;

  if(difficulty === 'easy'){
    let best = moves[0], bestScore = -Infinity;
    for(let i=0;i<moves.length;i++){
      const next = applyRawMove(st, moves[i], 'Q');
      const res = alphaBeta(next, 1, -Infinity, Infinity, false, 0, 1);
      const jitter = (Math.random() * 170) - 85;
      const sc = -res.score + jitter;
      if(sc > bestScore){bestScore = sc; best = moves[i];}
    }
    return {move: best, promo: 'Q'};
  }

  if(difficulty === 'medium'){
    let best = moves[0], bestScore = -Infinity;
    const openingJitter = st.fullmove <= 4 ? 36 : 8;
    const deadline = performance.now() + (smallScreen ? 150 : 240);
    for(let i=0;i<moves.length;i++){
      const next = applyRawMove(st, moves[i], 'Q');
      const res = alphaBeta(next, 2, -Infinity, Infinity, true, deadline, 1);
      const sc = -res.score + (Math.random() * openingJitter - openingJitter / 2);
      if(sc > bestScore){bestScore = sc; best = moves[i];}
    }
    return {move: best, promo: 'Q'};
  }

  const deadline = performance.now() + (smallScreen ? 240 : 400);
  let globalBest = moves[0];
  for(let depth = 1; depth <= 4; depth++){
    let iterBest = globalBest;
    let iterBestScore = -Infinity;
    let aborted = false;
    const ordered = [globalBest].concat(moves.filter(m => m !== globalBest));
    let alpha = -Infinity, beta = Infinity;
    for(let i=0;i<ordered.length;i++){
      const next = applyRawMove(st, ordered[i], 'Q');
      const res = alphaBeta(next, depth - 1, -beta, -alpha, true, deadline, 1);
      if(res.aborted){aborted = true; break;}
      const sc = -res.score;
      if(sc > iterBestScore){
        iterBestScore = sc;
        iterBest = ordered[i];
      }
      if(sc > alpha) alpha = sc;
    }
    if(!aborted){
      globalBest = iterBest;
      if(iterBestScore > 90000) break;
    } else {
      break;
    }
  }
  return {move: globalBest, promo: 'Q'};
}

// ==================== ONLINE ROOM CODE HELPERS ====================
function generateRoomCode(){
  let code = '';
  for(let i=0;i<6;i++) code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  return code;
}

function normalizePeerId(raw){
  const cleaned = String(raw || '').trim().toLowerCase().replace(/^kode:\s*/i, '').replace(/\s+/g, '');
  if(!cleaned) return '';
  return cleaned.startsWith(ROOM_PREFIX) ? cleaned : ROOM_PREFIX + cleaned;
}

// ==================== SOUND FX (WEB AUDIO API) ====================
const SoundFX = {
  ctx: null,
  enabled: true,
  ensure(){
    if(!this.enabled || typeof window === 'undefined') return null;
    if(!this.ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(AC) this.ctx = new AC();
    }
    if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
    return this.ctx;
  },
  tone(freq, dur, type='triangle', gainVal=0.14, delay=0, slideTo=null){
    const ctx = this.ensure();
    if(!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if(slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },
  play(kind){
    if(!this.enabled) return;
    if(kind === 'move'){
      this.tone(185, 0.075, 'triangle', 0.16, 0, 115);
    } else if(kind === 'capture'){
      this.tone(240, 0.06, 'sawtooth', 0.12, 0, 95);
      this.tone(135, 0.09, 'triangle', 0.18, 0.015, 72);
    } else if(kind === 'castle'){
      this.tone(190, 0.07, 'triangle', 0.14, 0, 120);
      this.tone(235, 0.07, 'triangle', 0.14, 0.085, 145);
    } else if(kind === 'check'){
      this.tone(520, 0.12, 'sine', 0.15, 0, 440);
      this.tone(660, 0.14, 'triangle', 0.12, 0.05, 580);
    } else if(kind === 'promote'){
      this.tone(440, 0.09, 'triangle', 0.14, 0);
      this.tone(554, 0.09, 'triangle', 0.14, 0.07);
      this.tone(659, 0.14, 'triangle', 0.16, 0.14);
    } else if(kind === 'gameover'){
      this.tone(392, 0.14, 'triangle', 0.14, 0);
      this.tone(493, 0.14, 'triangle', 0.14, 0.11);
      this.tone(587, 0.28, 'triangle', 0.16, 0.22);
    } else if(kind === 'notify'){
      this.tone(587, 0.09, 'sine', 0.1, 0, 740);
    }
  }
};

// Export engine for Node testing and debugging
root.RuangCaturEngine = {
  GLYPH, PIECE_VAL, createInitialState, cloneState, positionKey,
  sideOf, inside, sqName, findKing, isSquareAttacked, inCheck,
  pseudoMovesFor, legalMovesFor, allLegalMoves, applyMoveToState,
  isInsufficientMaterial, hasMatingMaterial, evaluateStatus,
  formatSAN, toFEN, toPGN, getCapturedPieces,
  evaluateBoard, chooseAIMove, generateRoomCode, normalizePeerId
};

if(typeof document === 'undefined') return;

// ==================== UI & APPLICATION CONTROLLER ====================
const $ = id => document.getElementById(id);
const boardEl = $('board'), boardWrapEl = $('boardWrap'), movesEl = $('moves');
const dragGhost = $('dragGhost');
const dragGhostSvg = dragGhost.querySelector('svg');
const dragGhostUse = $('dragGhostUse');

let gameMode = 'local'; // 'local' | 'ai' | 'online'
let aiDiff = 'medium';
let aiPlayerSide = 'w'; // human side when playing AI
let flipped = false;
const defaultViewMode = (typeof window !== 'undefined' && window.innerWidth <= 860) ? '2d' : '3d';
let viewMode = localStorage.getItem('rc_view') || defaultViewMode;
const rawSavedTheme = localStorage.getItem('rc_theme');
let boardTheme = rawSavedTheme === 'emerald' ? 'forest' : (rawSavedTheme === 'classic' ? 'wood' : (rawSavedTheme || 'forest'));
SoundFX.enabled = localStorage.getItem('rc_sound') !== 'off';

let state = createInitialState();
let snapshots = [cloneState(state)];
let history = [];
let viewPly = null; // null = live, number = index in snapshots
let selected = null;
let legal = [];
let pendingPromo = null; // { move, opts }
let aiTimer = null;
let lastAnim = null; // { fromRect, r, c }

// Persistent 64-square board DOM pool
const cells = [];
let lastAxisFlipped = null;

// Clock state (on-demand)
let clockPreset = 0; // seconds (0 = unlimited)
let clockMs = {w:null, b:null};
let lastTickAt = null;
let clockInterval = null;
let lastClockRenderKey = '';

// Online state (PeerJS)
let peer = null, conn = null;
let netRole = 'local'; // 'local' | 'host' | 'guest'
let localSide = null;  // 'w' | 'b' | null
let currentRoomCode = '';
let pendingDrawFrom = null;

// Reflow-free drag state
let dragState = null; // { r, c, startX, startY, active, piece, hoverR, hoverC, clickTarget }
let boardMetrics = null;
let dragRaf = 0;
let dragLastX = 0, dragLastY = 0;

// ==================== PREFERENCES & TOAST ====================
let toastTimer = null;
function toast(msg, ms = 2200){
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function applyTheme(theme){
  const mapped = theme === 'emerald' ? 'forest' : (theme === 'classic' ? 'wood' : theme);
  boardTheme = (mapped === 'forest' || mapped === 'wood' || mapped === 'slate') ? mapped : 'forest';
  document.body.dataset.theme = boardTheme;
  localStorage.setItem('rc_theme', boardTheme);
  document.querySelectorAll('[data-theme-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeBtn === boardTheme);
  });
}

function applyViewMode(mode){
  viewMode = mode;
  localStorage.setItem('rc_view', mode);
  boardWrapEl.classList.toggle('flat', mode === '2d');
  const btn = $('viewToggle');
  btn.textContent = mode === '3d' ? '3D' : '2D';
  btn.classList.toggle('active', mode === '3d');
}

function updateSoundBtn(){
  const btn = $('soundToggle');
  btn.textContent = SoundFX.enabled ? '🔊' : '🔇';
  btn.setAttribute('aria-label', SoundFX.enabled ? 'Bisukan suara' : 'Aktifkan suara');
  btn.classList.toggle('active', SoundFX.enabled);
}

// ==================== CLOCK LOGIC ====================
function formatClock(ms){
  if(ms === null || ms === undefined) return '∞';
  const clamped = Math.max(0, ms);
  if(clamped < 15000){
    const secs = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `00:${String(secs).padStart(2,'0')}.${tenths}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
}

function resetClock(sec){
  clockPreset = sec;
  clockMs = sec > 0 ? {w: sec * 1000, b: sec * 1000} : {w: null, b: null};
  lastTickAt = null;
  lastClockRenderKey = '';
  document.querySelectorAll('#clockPresets .preset-btn').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.preset) === sec);
  });
  syncClockTimer();
  renderClock();
}

function renderClock(){
  const wStr = formatClock(clockMs.w);
  const bStr = formatClock(clockMs.b);
  const running = state.status === 'playing' && clockMs.w !== null;
  const wAct = running && state.turn === 'w';
  const bAct = running && state.turn === 'b';
  const wLow = clockMs.w !== null && clockMs.w < 15000;
  const bLow = clockMs.b !== null && clockMs.b < 15000;
  const showMini = clockMs.w !== null;
  const key = `${wStr}|${bStr}|${wAct?1:0}${bAct?1:0}${wLow?1:0}${bLow?1:0}${flipped?1:0}${showMini?1:0}`;
  if(key === lastClockRenderKey) return;
  lastClockRenderKey = key;

  $('clockW').textContent = wStr;
  $('clockB').textContent = bStr;
  const wBox = $('clockWBox'), bBox = $('clockBBox');
  wBox.classList.toggle('active', wAct);
  bBox.classList.toggle('active', bAct);
  wBox.classList.toggle('low', wLow);
  bBox.classList.toggle('low', bLow);

  const topIsW = flipped;
  const topMini = $('topClockMini'), botMini = $('bottomClockMini');
  topMini.textContent = topIsW ? wStr : bStr;
  botMini.textContent = topIsW ? bStr : wStr;
  topMini.className = 'mini-clock' + (showMini ? ' show' : '') + ((topIsW ? wAct : bAct) ? ' active' : '') + ((topIsW ? wLow : bLow) ? ' low' : '');
  botMini.className = 'mini-clock' + (showMini ? ' show' : '') + ((topIsW ? bAct : wAct) ? ' active' : '') + ((topIsW ? bLow : wLow) ? ' low' : '');
}

function syncClockTimer(){
  const shouldTick = state.status === 'playing' && clockMs.w !== null && history.length >= 1;
  if(!shouldTick){
    if(clockInterval){ clearInterval(clockInterval); clockInterval = null; }
    lastTickAt = null;
    return;
  }
  if(clockInterval) return;
  lastTickAt = Date.now();
  clockInterval = setInterval(() => {
    if(state.status !== 'playing' || clockMs.w === null || history.length < 1){
      syncClockTimer();
      return;
    }
    const now = Date.now();
    if(lastTickAt === null){ lastTickAt = now; return; }
    const dt = now - lastTickAt;
    lastTickAt = now;
    const active = state.turn;
    clockMs[active] = Math.max(0, clockMs[active] - dt);
    renderClock();
    if(clockMs[active] <= 0){
      const opp = active === 'w' ? 'b' : 'w';
      state.status = 'timeout';
      state.winner = hasMatingMaterial(state.board, opp) ? opp : 'draw';
      snapshots[snapshots.length - 1] = cloneState(state);
      syncClockTimer();
      if(aiTimer){clearTimeout(aiTimer); aiTimer = null;}
      SoundFX.play('gameover');
      render();
      showGameOverModal();
    }
  }, 100);
}

// ==================== GAME FLOW & MODES ====================
function canInteractBoard(){
  if(viewPly !== null) return false;
  if(state.status !== 'playing') return false;
  if(pendingPromo) return false;
  if(gameMode === 'ai' && state.turn !== aiPlayerSide) return false;
  if(gameMode === 'online'){
    if(!conn || !conn.open || state.turn !== localSide) return false;
  }
  return true;
}

function setMode(mode, fromUser = false){
  if(gameMode === 'online' && mode !== 'online' && (peer || conn)){
    disconnectOnline(true);
  }
  gameMode = mode;
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  $('botBox').classList.toggle('show', mode === 'ai');
  $('onlineBox').classList.toggle('show', mode === 'online');

  if(mode === 'local'){
    $('topModeText').textContent = 'MEJA LOKAL · 2 PEMAIN';
    netRole = 'local'; localSide = null;
    flipped = false;
  } else if(mode === 'ai'){
    $('topModeText').textContent = `LAWAN BOT · ${aiDiff.toUpperCase()}`;
    netRole = 'local'; localSide = null;
    flipped = aiPlayerSide === 'b';
  } else {
    $('topModeText').textContent = 'MABAR ONLINE · PEER-TO-PEER';
  }
  resetGame();
  if(fromUser && typeof window !== 'undefined' && window.innerWidth <= 860){
    const target = mode === 'online' ? $('onlineBox') : (mode === 'ai' ? $('botBox') : null);
    if(target && typeof target.scrollIntoView === 'function'){
      setTimeout(() => target.scrollIntoView({behavior:'smooth', block:'nearest'}), 60);
    }
  }
}

function resetGame(skipNet = false){
  if(aiTimer){clearTimeout(aiTimer); aiTimer = null;}
  $('botStatus').textContent = '';
  if(gameMode === 'online' && !skipNet && netRole === 'guest' && conn && conn.open){
    conn.send({type:'restart'});
    toast('Meminta permainan baru ke host…');
    return;
  }
  closeModals();
  pendingDrawFrom = null;
  $('drawBanner').classList.remove('show');
  state = createInitialState();
  snapshots = [cloneState(state)];
  history = [];
  viewPly = null;
  selected = null;
  legal = [];
  lastAnim = null;
  resetClock(clockPreset);
  render();
  if(gameMode === 'online' && !skipNet && netRole === 'host' && conn && conn.open){
    sendNetSync();
  }
  if(gameMode === 'ai' && state.turn !== aiPlayerSide){
    scheduleAIMove();
  }
}

function getCell(r, c){
  if(!cells.length) return null;
  const vr = flipped ? 7 - r : r;
  const vc = flipped ? 7 - c : c;
  return cells[vr * 8 + vc] || null;
}

function getSquareRect(r, c){
  const cell = getCell(r, c);
  return cell ? cell.sq.getBoundingClientRect() : null;
}

function commitMove(move, promoPiece = 'Q', opts = {}){
  const prevState = state;
  const prevRect = opts.noAnim ? null : getSquareRect(move.sr, move.sc);
  const nextState = applyMoveToState(prevState, move, promoPiece, true);
  const san = formatSAN(prevState, move, nextState, promoPiece);

  state = nextState;
  snapshots.push(cloneState(state));
  history.push({
    from: sqName(move.sr, move.sc),
    to: sqName(move.tr, move.tc),
    piece: prevState.board[move.sr][move.sc],
    captured: nextState._captured || '',
    san,
    move: {sr:move.sr, sc:move.sc, tr:move.tr, tc:move.tc, special:move.special},
    promo: promoPiece
  });
  viewPly = null;
  selected = null;
  legal = [];
  lastTickAt = clockMs.w !== null ? Date.now() : null;

  if(opts.remoteClock){
    clockMs = {w: opts.remoteClock.w, b: opts.remoteClock.b};
  }
  syncClockTimer();

  if(state.status !== 'playing') SoundFX.play('gameover');
  else if(state.inCheckSide) SoundFX.play('check');
  else if(move.special === 'promo') SoundFX.play('promote');
  else if(move.special === 'castle-k' || move.special === 'castle-q') SoundFX.play('castle');
  else if(nextState._captured) SoundFX.play('capture');
  else SoundFX.play('move');

  lastAnim = prevRect ? {fromRect: prevRect, r: move.tr, c: move.tc} : null;
  render();

  if(pendingDrawFrom){
    pendingDrawFrom = null;
    $('drawBanner').classList.remove('show');
  }

  if(gameMode === 'online' && !opts.fromRemote && conn && conn.open){
    conn.send({
      type: 'move',
      move: {sr:move.sr, sc:move.sc, tr:move.tr, tc:move.tc, special:move.special},
      promo: promoPiece,
      clockMs: clockMs
    });
  }

  if(state.status !== 'playing'){
    showGameOverModal();
    return;
  }

  if(gameMode === 'ai' && state.turn !== aiPlayerSide){
    scheduleAIMove();
  }
}

function handleMoveRequest(move, opts = {}){
  if(move.special === 'promo' && !opts.promo){
    openPromoModal(state.turn, move, opts);
    return;
  }
  commitMove(move, opts.promo || 'Q', opts);
}

function scheduleAIMove(){
  if(aiTimer) clearTimeout(aiTimer);
  if(gameMode !== 'ai' || state.status !== 'playing' || state.turn === aiPlayerSide) return;
  $('botStatus').textContent = 'Bot sedang berpikir…';
  const schedule = () => {
    aiTimer = setTimeout(() => {
      aiTimer = null;
      $('botStatus').textContent = '';
      if(gameMode !== 'ai' || state.status !== 'playing' || state.turn === aiPlayerSide) return;
      const choice = chooseAIMove(state, aiDiff);
      if(choice) commitMove(choice.move, choice.promo);
    }, 120);
  };
  if(typeof requestAnimationFrame === 'function') requestAnimationFrame(schedule);
  else schedule();
}

function undoMove(){
  if(gameMode === 'online') return toast('Undo tidak tersedia saat mabar online.');
  if(history.length === 0) return;
  if(aiTimer){clearTimeout(aiTimer); aiTimer = null;}
  $('botStatus').textContent = '';
  closeModals();

  let steps = 1;
  if(gameMode === 'ai'){
    if(state.turn === aiPlayerSide && history.length >= 2) steps = 2;
    else if(state.turn !== aiPlayerSide) steps = 1;
    else if(history.length === 1 && aiPlayerSide === 'b') return;
  }

  const targetLen = Math.max(1, snapshots.length - steps);
  snapshots = snapshots.slice(0, targetLen);
  history = history.slice(0, targetLen - 1);
  state = cloneState(snapshots[snapshots.length - 1]);
  viewPly = null;
  selected = null;
  legal = [];
  lastAnim = null;
  syncClockTimer();
  render();
  SoundFX.play('move');
}

function setViewPly(ply){
  if(ply === null || ply >= snapshots.length - 1){
    viewPly = null;
  } else {
    viewPly = Math.max(0, ply);
  }
  selected = null;
  legal = [];
  lastAnim = null;
  render();
}

// ==================== MODALS ====================
function openPromoModal(turnSide, move, opts){
  pendingPromo = {move, opts};
  const grid = $('promoGrid');
  grid.innerHTML = '';
  const items = [
    {k:'Q', name:'Ratu'},
    {k:'R', name:'Benteng'},
    {k:'B', name:'Menteri'},
    {k:'N', name:'Kuda'}
  ];
  for(const item of items){
    const colorCls = turnSide === 'w' ? 'white' : 'black';
    const spId = '#sp-' + item.k.toLowerCase();
    const btn = document.createElement('button');
    btn.className = 'promo-btn';
    btn.innerHTML = `<svg class="promo-svg piece-svg show ${colorCls}" viewBox="0 0 45 45"><use href="${spId}"/></svg><span class="promo-label">${item.name}</span>`;
    btn.onclick = () => {
      const p = pendingPromo;
      pendingPromo = null;
      $('promoModal').classList.remove('show');
      if(p) commitMove(p.move, item.k, p.opts);
    };
    grid.appendChild(btn);
  }
  $('promoModal').classList.add('show');
}

function closeModals(){
  pendingPromo = null;
  $('promoModal').classList.remove('show');
  $('gameOverModal').classList.remove('show');
}

function showGameOverModal(){
  const ey = $('overEyebrow'), ti = $('overTitle'), de = $('overDesc');
  const winName = state.winner === 'w' ? 'Putih' : state.winner === 'b' ? 'Hitam' : 'Seri';
  const map = {
    checkmate: ['SKAKMAT!', `${winName} memenangkan pertandingan dalam ${history.length} langkah.`],
    stalemate: ['REMIS · STALEMATE', 'Pemain tidak memiliki langkah sah dan tidak sedang skak.'],
    threefold: ['REMIS · PENGULANGAN 3×', 'Posisi papan yang sama terulang tiga kali.'],
    'fifty-move': ['REMIS · 50 LANGKAH', '50 langkah penuh tanpa gerak pion atau makan bidak.'],
    insufficient: ['REMIS · MATERI TIDAK CUKUP', 'Bidak yang tersisa tidak memungkinkan terjadinya skakmat.'],
    timeout: state.winner === 'draw'
      ? ['WAKTU HABIS · REMIS', 'Waktu habis, namun lawan tidak memiliki materi skakmat.']
      : ['WAKTU HABIS!', `${winName} menang karena waktu lawan habis.`],
    resign: ['MENYERAH', `${winName} dinyatakan menang.`],
    'draw-agreed': ['REMIS DISEPAKATI', 'Kedua pemain sepakat mengakhiri pertandingan seri.']
  };
  const info = map[state.status] || ['PERMAINAN SELESAI', ''];
  ey.textContent = state.winner === 'draw' ? 'HASIL SERI (½–½)' : `${winName.toUpperCase()} MENANG`;
  ti.textContent = info[0];
  de.textContent = info[1];
  $('gameOverModal').classList.add('show');
}

// ==================== RENDERING ====================
function renderPlayerRow(prefix, sideColor){
  const isW = sideColor === 'w';
  const avatarEl = $(prefix + 'Avatar');
  const nameEl = $(prefix + 'Name');
  const metaEl = $(prefix + 'Meta');
  const capEl = $(prefix + 'Captured');
  const pillEl = $(prefix + 'Turn');

  avatarEl.className = 'avatar ' + (isW ? 'white' : 'black');
  avatarEl.innerHTML = `<svg class="piece-svg show ${isW ? 'white' : 'black'}" viewBox="0 0 45 45"><use href="#sp-k"/></svg>`;
  nameEl.textContent = isW ? 'Putih' : 'Hitam';

  if(gameMode === 'local'){
    metaEl.textContent = (isW ? 'PEMAIN 01' : 'PEMAIN 02') + ' · LOKAL';
  } else if(gameMode === 'ai'){
    metaEl.textContent = sideColor === aiPlayerSide ? 'KAMU · MANUSIA' : `BOT AI · ${aiDiff.toUpperCase()}`;
  } else {
    if(localSide){
      metaEl.textContent = sideColor === localSide ? 'KAMU · ONLINE' : 'LAWAN · ONLINE';
    } else {
      metaEl.textContent = 'MENUNGGU KONEKSI';
    }
  }

  const displaySt = viewPly !== null ? snapshots[viewPly] : state;
  const caps = getCapturedPieces(displaySt.board);
  const capList = caps[sideColor];
  const adv = isW ? caps.wAdv : caps.bAdv;
  const capColor = isW ? 'black' : 'white';
  capEl.innerHTML = capList.map(p => `<svg class="cap-svg piece-svg show ${capColor}" viewBox="0 0 45 45"><use href="#sp-${p.toLowerCase()}"/></svg>`).join('') +
    (adv > 0 ? `<span class="cap-adv">+${adv}</span>` : '');

  if(displaySt.status !== 'playing'){
    pillEl.className = 'turn-pill' + (displaySt.winner === sideColor ? ' active' : '');
    pillEl.textContent = displaySt.winner === sideColor ? 'MENANG' : (displaySt.winner === 'draw' ? 'REMIS' : 'SELESAI');
  } else if(displaySt.inCheckSide === sideColor){
    pillEl.className = 'turn-pill check';
    pillEl.textContent = 'SKAK!';
  } else if(displaySt.turn === sideColor){
    pillEl.className = 'turn-pill active';
    pillEl.textContent = 'GILIRAN';
  } else {
    pillEl.className = 'turn-pill';
    pillEl.textContent = 'MENUNGGU';
  }
}

function renderMoves(){
  if(!history.length){
    movesEl.innerHTML = '<div class="empty">Langkah pertama menantimu.</div>';
    $('moveCount').textContent = '0 LANGKAH';
  } else {
    movesEl.innerHTML = '';
    const activePly = viewPly !== null ? viewPly : history.length;
    for(let i=0;i<history.length;i+=2){
      const row = document.createElement('div');
      row.className = 'move';
      const num = document.createElement('span');
      num.className = 'move-num';
      num.textContent = String(i/2 + 1).padStart(2,'0');
      row.appendChild(num);

      const mkPly = (idx) => {
        const item = history[idx];
        if(!item){
          const sp = document.createElement('span');
          sp.textContent = '·';
          sp.style.padding = '4px 6px';
          return sp;
        }
        const btn = document.createElement('button');
        btn.className = 'ply-btn' + (activePly === idx + 1 ? ' active' : '');
        btn.textContent = item.san;
        btn.onclick = () => setViewPly(idx + 1 >= history.length ? null : idx + 1);
        return btn;
      };
      row.appendChild(mkPly(i));
      row.appendChild(mkPly(i + 1));
      movesEl.appendChild(row);
    }
    $('moveCount').textContent = `${history.length} LANGKAH`;
    if(viewPly === null) movesEl.scrollTop = movesEl.scrollHeight;
  }

  const curPly = viewPly !== null ? viewPly : history.length;
  $('repFirst').disabled = history.length === 0 || curPly === 0;
  $('repPrev').disabled = history.length === 0 || curPly === 0;
  $('repNext').disabled = viewPly === null;
  $('repLast').disabled = viewPly === null;
  $('mPrev').disabled = $('repPrev').disabled;
  $('mNext').disabled = $('repNext').disabled;

  const reviewEl = $('reviewPill');
  reviewEl.classList.toggle('show', viewPly !== null);
  if(viewPly !== null) $('reviewLabel').textContent = `TINJAU PLY ${viewPly}/${history.length}`;
}

function initBoardDOM(){
  if(cells.length) return;
  boardEl.innerHTML = '';
  const frag = document.createDocumentFragment();
  const svgNS = 'http://www.w3.org/2000/svg';
  for(let i=0;i<64;i++){
    const sq = document.createElement('div');
    sq.className = 'square';
    const rankEl = document.createElement('span');
    rankEl.className = 'sq-rank';
    const fileEl = document.createElement('span');
    fileEl.className = 'sq-file';
    const hintEl = document.createElement('i');
    hintEl.className = 'hint';
    const svgEl = document.createElementNS(svgNS, 'svg');
    svgEl.setAttribute('viewBox', '0 0 45 45');
    svgEl.setAttribute('class', 'piece-svg');
    const useEl = document.createElementNS(svgNS, 'use');
    svgEl.appendChild(useEl);
    sq.appendChild(rankEl);
    sq.appendChild(fileEl);
    sq.appendChild(hintEl);
    sq.appendChild(svgEl);
    frag.appendChild(sq);
    cells.push({
      sq, rankEl, fileEl, hintEl, svgEl, useEl,
      r: -1, c: -1,
      sqCls: '', hintCls: 'hint', pieceChar: '', pieceCls: 'piece-svg',
      rankTxt: '', fileTxt: ''
    });
  }
  boardEl.appendChild(frag);
}

function updateSelectionOnly(){
  const displaySt = viewPly !== null ? snapshots[viewPly] : state;
  const kingCheckPos = displaySt.inCheckSide ? findKing(displaySt.board, displaySt.inCheckSide) : null;
  for(let i=0;i<64;i++){
    const cell = cells[i];
    const r = cell.r, c = cell.c;
    const isLast = displaySt.last && ((displaySt.last[0]===r && displaySt.last[1]===c) || (displaySt.last[2]===r && displaySt.last[3]===c));
    const isCheck = kingCheckPos && kingCheckPos[0]===r && kingCheckPos[1]===c;
    const isSel = viewPly === null && selected && selected[0]===r && selected[1]===c;
    const sqCls = 'square ' + ((r + c) % 2 ? 'dark' : 'light') + (isLast ? ' last' : '') + (isCheck ? ' check' : '') + (isSel ? ' selected' : '');
    if(cell.sqCls !== sqCls){
      cell.sqCls = sqCls;
      cell.sq.className = sqCls;
    }

    let hintCls = 'hint';
    if(viewPly === null){
      const m = legal.find(x => x.tr === r && x.tc === c);
      if(m){
        const isCap = !!displaySt.board[r][c] || m.special === 'ep';
        hintCls = isCap ? 'hint show capture' : 'hint show';
      }
    }
    if(cell.hintCls !== hintCls){
      cell.hintCls = hintCls;
      cell.hintEl.className = hintCls;
    }
  }
}

function renderBoard(){
  initBoardDOM();
  const displaySt = viewPly !== null ? snapshots[viewPly] : state;
  const kingCheckPos = displaySt.inCheckSide ? findKing(displaySt.board, displaySt.inCheckSide) : null;
  const updateCoords = lastAxisFlipped !== flipped;

  for(let vr=0;vr<8;vr++){
    const r = flipped ? 7 - vr : vr;
    for(let vc=0;vc<8;vc++){
      const c = flipped ? 7 - vc : vc;
      const cell = cells[vr * 8 + vc];
      if(cell.r !== r || cell.c !== c){
        cell.r = r; cell.c = c;
        cell.sq.dataset.r = r;
        cell.sq.dataset.c = c;
      }

      if(updateCoords){
        const rTxt = vc === 0 ? String(8 - r) : '';
        const fTxt = vr === 7 ? FILES[c] : '';
        if(cell.rankTxt !== rTxt){ cell.rankTxt = rTxt; cell.rankEl.textContent = rTxt; }
        if(cell.fileTxt !== fTxt){ cell.fileTxt = fTxt; cell.fileEl.textContent = fTxt; }
      }

      const isLast = displaySt.last && ((displaySt.last[0]===r && displaySt.last[1]===c) || (displaySt.last[2]===r && displaySt.last[3]===c));
      const isCheck = kingCheckPos && kingCheckPos[0]===r && kingCheckPos[1]===c;
      const isSel = viewPly === null && selected && selected[0]===r && selected[1]===c;
      const sqCls = 'square ' + ((r + c) % 2 ? 'dark' : 'light') + (isLast ? ' last' : '') + (isCheck ? ' check' : '') + (isSel ? ' selected' : '');
      if(cell.sqCls !== sqCls){
        cell.sqCls = sqCls;
        cell.sq.className = sqCls;
      }

      let hintCls = 'hint';
      if(viewPly === null){
        const m = legal.find(x => x.tr === r && x.tc === c);
        if(m){
          const isCap = !!displaySt.board[r][c] || m.special === 'ep';
          hintCls = isCap ? 'hint show capture' : 'hint show';
        }
      }
      if(cell.hintCls !== hintCls){
        cell.hintCls = hintCls;
        cell.hintEl.className = hintCls;
      }

      const p = displaySt.board[r][c];
      const pCls = p ? ('piece-svg show ' + (sideOf(p)==='w' ? 'white' : 'black')) : 'piece-svg';
      if(cell.pieceChar !== p){
        cell.pieceChar = p;
        if(p){
          cell.useEl.setAttribute('href', '#sp-' + p.toLowerCase());
        }
      }
      if(cell.pieceCls !== pCls){
        cell.pieceCls = pCls;
        cell.svgEl.setAttribute('class', pCls);
      }
    }
  }
  lastAxisFlipped = flipped;

  if(lastAnim){
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const destCell = !reduced ? getCell(lastAnim.r, lastAnim.c) : null;
    const pieceEl = destCell && destCell.pieceChar ? destCell.svgEl : null;
    if(pieceEl && typeof pieceEl.animate === 'function'){
      const destRect = destCell.sq.getBoundingClientRect();
      const dx = lastAnim.fromRect.left - destRect.left;
      const dy = lastAnim.fromRect.top - destRect.top;
      if(Math.abs(dx) > 1 || Math.abs(dy) > 1){
        pieceEl.animate(
          [
            {transform: `translate3d(${dx}px, ${dy}px, 0)`},
            {transform: 'translate3d(0, 0, 0)'}
          ],
          {duration: 165, easing: 'cubic-bezier(.22,.9,.3,1)'}
        );
      }
    }
    lastAnim = null;
  }
}

function render(){
  renderBoard();
  renderPlayerRow('top', flipped ? 'w' : 'b');
  renderPlayerRow('bottom', flipped ? 'b' : 'w');
  renderClock();
  renderMoves();

  const panelStateEl = $('panelState');
  if(state.status === 'playing'){
    panelStateEl.textContent = state.inCheckSide ? 'SKAK!' : (history.length ? 'BERLANGSUNG' : 'SIAP');
  } else {
    panelStateEl.textContent = 'SELESAI';
  }

  $('undoBtn').disabled = gameMode === 'online' || history.length === 0;
  $('mUndo').disabled = $('undoBtn').disabled;
  $('resignBtn').disabled = state.status !== 'playing' || (gameMode === 'online' && (!conn || !conn.open));
  $('drawBtn').disabled = state.status !== 'playing' || (gameMode === 'online' && (!conn || !conn.open));
}

// ==================== CLICK & REFLOW-FREE GPU DRAG-AND-DROP ====================
function squareFromPoint(x, y){
  if(!boardMetrics) return null;
  const vc = Math.floor((x - boardMetrics.innerLeft) / boardMetrics.cellW);
  const vr = Math.floor((y - boardMetrics.innerTop) / boardMetrics.cellH);
  if(vr < 0 || vr > 7 || vc < 0 || vc > 7) return null;
  return {
    r: flipped ? 7 - vr : vr,
    c: flipped ? 7 - vc : vc
  };
}

function setDropHover(r, c){
  if(dragState && dragState.hoverR === r && dragState.hoverC === c) return;
  if(dragState && dragState.hoverR >= 0){
    const prev = getCell(dragState.hoverR, dragState.hoverC);
    if(prev) prev.sq.classList.remove('drop-target');
  }
  if(!dragState) return;
  if(r >= 0 && legal.some(m => m.tr === r && m.tc === c)){
    const next = getCell(r, c);
    if(next) next.sq.classList.add('drop-target');
    dragState.hoverR = r;
    dragState.hoverC = c;
  } else {
    dragState.hoverR = -1;
    dragState.hoverC = -1;
  }
}

function applyDragFrame(){
  dragRaf = 0;
  if(!dragState || !dragState.active) return;
  dragGhost.style.transform = `translate3d(${dragLastX}px, ${dragLastY}px, 0) translate(-50%, -58%) scale(1.1)`;
  const hit = squareFromPoint(dragLastX, dragLastY);
  if(hit) setDropHover(hit.r, hit.c);
  else setDropHover(-1, -1);
}

boardEl.addEventListener('pointerdown', (e) => {
  if(e.button !== 0 && e.pointerType === 'mouse') return;
  const sq = e.target.closest('.square');
  if(!sq) return;
  SoundFX.ensure();
  const r = Number(sq.dataset.r), c = Number(sq.dataset.c);

  if(!canInteractBoard()){
    if(viewPly !== null) toast('Sedang meninjau riwayat. Klik "Ke Live" untuk lanjut bermain.');
    return;
  }

  const p = state.board[r][c];
  if(selected && legal.some(m => m.tr === r && m.tc === c)){
    dragState = {r, c, startX:e.clientX, startY:e.clientY, active:false, clickTarget:true, hoverR:-1, hoverC:-1};
    return;
  }

  if(p && sideOf(p) === state.turn){
    selected = [r, c];
    legal = legalMovesFor(state, r, c);
    updateSelectionOnly();
    dragState = {r, c, startX:e.clientX, startY:e.clientY, active:false, piece:p, hoverR:-1, hoverC:-1};
    try{ boardEl.setPointerCapture(e.pointerId); }catch{}
  } else if(selected){
    selected = null; legal = [];
    updateSelectionOnly();
  }
});

boardEl.addEventListener('pointermove', (e) => {
  if(!dragState || dragState.clickTarget) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  if(!dragState.active && (dx * dx + dy * dy) >= 36){
    dragState.active = true;
    const rect = boardEl.getBoundingClientRect();
    const bw = boardEl.clientLeft || 0;
    const bh = boardEl.clientTop || 0;
    const innerW = Math.max(8, rect.width - bw * 2);
    const innerH = Math.max(8, rect.height - bh * 2);
    boardMetrics = {
      innerLeft: rect.left + bw,
      innerTop: rect.top + bh,
      cellW: innerW / 8,
      cellH: innerH / 8
    };
    const srcCell = getCell(dragState.r, dragState.c);
    if(srcCell) srcCell.svgEl.classList.add('dragging-src');
    dragGhostSvg.setAttribute('class', 'piece-svg show ' + (sideOf(dragState.piece)==='w' ? 'white' : 'black'));
    dragGhostUse.setAttribute('href', '#sp-' + dragState.piece.toLowerCase());
    dragGhost.style.width = boardMetrics.cellW + 'px';
    dragGhost.style.height = boardMetrics.cellH + 'px';
    dragGhost.style.display = 'block';
  }
  if(dragState.active){
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    if(!dragRaf){
      if(typeof requestAnimationFrame === 'function') dragRaf = requestAnimationFrame(applyDragFrame);
      else applyDragFrame();
    }
  }
});

function finishPointer(e, cancelled = false){
  if(!dragState) return;
  if(dragRaf){
    if(typeof cancelAnimationFrame === 'function') cancelAnimationFrame(dragRaf);
    dragRaf = 0;
  }
  const ds = dragState;
  setDropHover(-1, -1);
  dragState = null;

  dragGhost.style.display = 'none';
  dragGhost.style.transform = 'translate3d(-9999px,-9999px,0)';
  const srcCell = getCell(ds.r, ds.c);
  if(srcCell) srcCell.svgEl.classList.remove('dragging-src');

  if(cancelled){
    boardMetrics = null;
    return;
  }

  if(ds.clickTarget){
    boardMetrics = null;
    const chosen = legal.find(m => m.tr === ds.r && m.tc === ds.c);
    if(chosen) handleMoveRequest(chosen);
    return;
  }

  if(ds.active){
    const hit = squareFromPoint(e.clientX, e.clientY);
    boardMetrics = null;
    if(hit){
      const chosen = legal.find(m => m.tr === hit.r && m.tc === hit.c);
      if(chosen){
        handleMoveRequest(chosen, {noAnim: true});
        return;
      }
    }
  }
  boardMetrics = null;
}

boardEl.addEventListener('pointerup', e => finishPointer(e, false));
boardEl.addEventListener('pointercancel', e => finishPointer(e, true));

// ==================== ONLINE MULTIPLAYER (TWO-WAY PEERJS) ====================
function netMessage(text, kind=''){
  const el = $('netStatus');
  el.textContent = text;
  el.className = 'online-status ' + kind;
}
function netBadge(text){ $('netBadge').textContent = text; }

function showRoomCode(code){
  currentRoomCode = code;
  const el = $('roomCode');
  el.textContent = 'KODE: ' + code;
  el.style.display = 'block';
  $('roomInput').value = code;
}

function sendNetSync(){
  if(!conn || !conn.open) return;
  conn.send({
    type: 'sync',
    state: cloneState(state),
    history: history,
    clockPreset,
    clockMs
  });
}

function handleNetMessage(msg){
  if(!msg || typeof msg !== 'object') return;
  if(msg.type === 'sync'){
    state = cloneState(msg.state);
    history = Array.isArray(msg.history) ? msg.history : [];
    snapshots = [createInitialState()];
    let cur = snapshots[0];
    for(const h of history){
      cur = applyMoveToState(cur, h.move, h.promo || 'Q', true);
      snapshots.push(cloneState(cur));
    }
    state = cloneState(msg.state);
    snapshots[snapshots.length - 1] = cloneState(state);
    clockPreset = msg.clockPreset || 0;
    clockMs = msg.clockMs || {w:null, b:null};
    lastClockRenderKey = '';
    document.querySelectorAll('#clockPresets .preset-btn').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.preset) === clockPreset);
    });
    viewPly = null; selected = null; legal = [];
    closeModals();
    syncClockTimer();
    render();
    if(state.status !== 'playing') showGameOverModal();
  } else if(msg.type === 'move'){
    if(!msg.move) return;
    const legalList = legalMovesFor(state, msg.move.sr, msg.move.sc);
    const matched = legalList.find(m => m.tr === msg.move.tr && m.tc === msg.move.tc && m.special === msg.move.special);
    if(matched){
      commitMove(matched, msg.promo || 'Q', {fromRemote: true, remoteClock: msg.clockMs});
    } else if(netRole === 'guest'){
      toast('Sinkronisasi langkah tidak cocok. Memuat ulang posisi…');
    }
  } else if(msg.type === 'restart'){
    if(netRole === 'host'){
      resetGame(false);
    }
  } else if(msg.type === 'resign'){
    state.status = 'resign';
    state.winner = msg.side === 'w' ? 'b' : 'w';
    snapshots[snapshots.length - 1] = cloneState(state);
    syncClockTimer();
    SoundFX.play('gameover');
    render();
    showGameOverModal();
  } else if(msg.type === 'draw-offer'){
    pendingDrawFrom = msg.side;
    $('drawBanner').classList.add('show');
    SoundFX.play('notify');
    toast('Lawan menawarkan hasil remis.');
  } else if(msg.type === 'draw-reply'){
    if(msg.accept){
      state.status = 'draw-agreed';
      state.winner = 'draw';
      snapshots[snapshots.length - 1] = cloneState(state);
      syncClockTimer();
      SoundFX.play('gameover');
      render();
      showGameOverModal();
    } else {
      toast('Tawaran remis ditolak oleh lawan.');
    }
  } else if(msg.type === 'chat'){
    SoundFX.play('notify');
    const sender = msg.side === 'w' ? 'Putih' : 'Hitam';
    toast(`${sender}: ${msg.text}`, 2600);
  }
}

function receiveConn(c, role){
  if(conn && conn.open){c.close(); return;}
  conn = c;
  netRole = role;
  localSide = role === 'host' ? 'w' : 'b';
  c.on('open', () => {
    flipped = localSide === 'b';
    netBadge('TERHUBUNG');
    netMessage(`Terhubung! Kamu bermain sebagai ${localSide === 'w' ? 'Putih' : 'Hitam'}.`, 'connected');
    $('leaveRoom').style.display = 'block';
    $('chatBar').classList.add('show');
    render();
    if(role === 'host') sendNetSync();
    SoundFX.play('notify');
  });
  c.on('data', handleNetMessage);
  c.on('close', () => {
    netBadge('TERPUTUS');
    netMessage('Koneksi terputus. Buat atau gabung ulang ruangan.', 'error');
    conn = null;
    $('chatBar').classList.remove('show');
    $('drawBanner').classList.remove('show');
  });
  c.on('error', () => netMessage('Koneksi bermasalah. Coba lagi.', 'error'));
}

function disconnectOnline(silent = false){
  if(conn){try{conn.close();}catch{} conn = null;}
  if(peer){try{peer.destroy();}catch{} peer = null;}
  netRole = 'local'; localSide = null; currentRoomCode = '';
  $('roomCode').style.display = 'none';
  $('leaveRoom').style.display = 'none';
  $('chatBar').classList.remove('show');
  $('drawBanner').classList.remove('show');
  netBadge('LOKAL');
  if(!silent) netMessage('Koneksi diputus. Siap membuat ruangan baru.');
  render();
}

function peerFailure(err){
  netBadge('GAGAL');
  const msg = err && err.type === 'unavailable-id'
    ? 'Kode ruangan sedang dipakai. Coba buat ulang.'
    : (err && err.type === 'peer-unavailable'
      ? 'Ruangan tidak ditemukan. Pastikan kode benar dan host sudah siap.'
      : 'Tidak bisa terhubung. Periksa koneksi internetmu.');
  netMessage(msg, 'error');
  if(peer){try{peer.destroy();}catch{} peer = null;}
}

// ==================== EVENT WIRING ====================
document.querySelectorAll('[data-theme-btn]').forEach(btn => {
  btn.onclick = () => applyTheme(btn.dataset.themeBtn);
});
$('viewToggle').onclick = () => applyViewMode(viewMode === '3d' ? '2d' : '3d');
$('soundToggle').onclick = () => {
  SoundFX.enabled = !SoundFX.enabled;
  localStorage.setItem('rc_sound', SoundFX.enabled ? 'on' : 'off');
  updateSoundBtn();
  if(SoundFX.enabled) SoundFX.play('notify');
};

document.querySelectorAll('.mode-tab').forEach(tab => {
  tab.onclick = () => setMode(tab.dataset.mode, true);
});

document.querySelectorAll('#botDifficulty .seg-btn').forEach(btn => {
  btn.onclick = () => {
    aiDiff = btn.dataset.diff;
    document.querySelectorAll('#botDifficulty .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    $('botLevelLabel').textContent = btn.textContent.toUpperCase();
    if(gameMode === 'ai') $('topModeText').textContent = `LAWAN BOT · ${aiDiff.toUpperCase()}`;
  };
});

document.querySelectorAll('#botSide .seg-btn').forEach(btn => {
  btn.onclick = () => {
    aiPlayerSide = btn.dataset.side;
    document.querySelectorAll('#botSide .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    flipped = aiPlayerSide === 'b';
    resetGame();
  };
});

document.querySelectorAll('#clockPresets .preset-btn').forEach(btn => {
  btn.onclick = () => {
    if(gameMode === 'online' && netRole === 'guest' && conn && conn.open){
      return toast('Hanya host yang dapat mengubah waktu permainan.');
    }
    const sec = Number(btn.dataset.preset);
    resetClock(sec);
    if(gameMode === 'online' && netRole === 'host' && conn && conn.open) sendNetSync();
  };
});

$('createRoom').onclick = () => {
  if(!window.Peer) return netMessage('Pustaka online gagal dimuat. Periksa internet lalu muat ulang.', 'error');
  disconnectOnline(true);
  netRole = 'host'; localSide = 'w'; flipped = false;
  const code = generateRoomCode();
  const peerId = ROOM_PREFIX + code.toLowerCase();
  netBadge('MENYIAPKAN');
  netMessage('Menyiapkan ruangan…');
  peer = new Peer(peerId);
  peer.on('open', () => {
    showRoomCode(code);
    netBadge('MENUNGGU');
    netMessage('Bagikan kode di atas. Teman bergabung sebagai Hitam.');
    $('leaveRoom').style.display = 'block';
    resetGame(true);
  });
  peer.on('connection', c => receiveConn(c, 'host'));
  peer.on('error', peerFailure);
};

$('joinRoom').onclick = () => {
  if(!window.Peer) return netMessage('Pustaka online gagal dimuat. Periksa internet lalu muat ulang.', 'error');
  const peerId = normalizePeerId($('roomInput').value);
  if(!peerId) return netMessage('Masukkan kode ruangan dari teman.', 'error');
  disconnectOnline(true);
  netRole = 'guest'; localSide = 'b';
  netBadge('MENGHUBUNGKAN');
  netMessage('Menghubungkan ke ruangan…');
  peer = new Peer();
  peer.on('open', () => {
    const c = peer.connect(peerId, {reliable:true});
    receiveConn(c, 'guest');
  });
  peer.on('error', peerFailure);
};

$('leaveRoom').onclick = () => disconnectOnline(false);

async function copyRoom(){
  const text = currentRoomCode || $('roomInput').value.trim().toUpperCase();
  if(!text) return netMessage('Buat ruangan dulu untuk mendapatkan kode.');
  try{
    await navigator.clipboard.writeText(text);
    netMessage('Kode tersalin! Kirim ke temanmu.', 'connected');
  }catch{
    $('roomInput').select();
    netMessage('Pilih dan salin kode ruangan di kotak input.');
  }
}
$('copyRoom').onclick = copyRoom;
$('roomCode').onclick = copyRoom;

// Draw & Resign
$('resignBtn').onclick = () => {
  if(state.status !== 'playing') return;
  if(aiTimer){clearTimeout(aiTimer); aiTimer = null;}
  $('botStatus').textContent = '';
  const loser = gameMode === 'online' ? localSide : (gameMode === 'ai' ? aiPlayerSide : state.turn);
  state.status = 'resign';
  state.winner = loser === 'w' ? 'b' : 'w';
  snapshots[snapshots.length - 1] = cloneState(state);
  syncClockTimer();
  if(gameMode === 'online' && conn && conn.open) conn.send({type:'resign', side:loser});
  SoundFX.play('gameover');
  render();
  showGameOverModal();
};

$('drawBtn').onclick = () => {
  if(state.status !== 'playing') return;
  if(gameMode === 'online' && conn && conn.open){
    conn.send({type:'draw-offer', side:localSide});
    toast('Tawaran remis dikirim ke lawan.');
    return;
  }
  if(aiTimer){clearTimeout(aiTimer); aiTimer = null;}
  $('botStatus').textContent = '';
  state.status = 'draw-agreed';
  state.winner = 'draw';
  snapshots[snapshots.length - 1] = cloneState(state);
  syncClockTimer();
  SoundFX.play('gameover');
  render();
  showGameOverModal();
};

$('acceptDraw').onclick = () => {
  $('drawBanner').classList.remove('show');
  pendingDrawFrom = null;
  if(conn && conn.open) conn.send({type:'draw-reply', accept:true});
  state.status = 'draw-agreed';
  state.winner = 'draw';
  snapshots[snapshots.length - 1] = cloneState(state);
  syncClockTimer();
  SoundFX.play('gameover');
  render();
  showGameOverModal();
};

$('declineDraw').onclick = () => {
  $('drawBanner').classList.remove('show');
  pendingDrawFrom = null;
  if(conn && conn.open) conn.send({type:'draw-reply', accept:false});
};

// Chat / emoji
document.querySelectorAll('.emoji-btn').forEach(btn => {
  btn.onclick = () => {
    if(!conn || !conn.open) return;
    const text = btn.dataset.chat;
    conn.send({type:'chat', text, side:localSide});
    toast(`Kamu: ${text}`, 1800);
  };
});
$('chatForm').onsubmit = (e) => {
  e.preventDefault();
  if(!conn || !conn.open) return;
  const text = $('chatInput').value.trim();
  if(!text) return;
  $('chatInput').value = '';
  conn.send({type:'chat', text, side:localSide});
  toast(`Kamu: ${text}`, 1800);
};

// Replay & actions
$('repFirst').onclick = () => setViewPly(0);
$('repPrev').onclick = () => {
  const cur = viewPly !== null ? viewPly : history.length;
  setViewPly(cur - 1);
};
$('repNext').onclick = () => {
  if(viewPly === null) return;
  setViewPly(viewPly + 1 >= history.length ? null : viewPly + 1);
};
$('repLast').onclick = () => setViewPly(null);
$('backToLive').onclick = () => setViewPly(null);

$('undoBtn').onclick = undoMove;
$('reset').onclick = () => resetGame(false);
$('flip').onclick = () => { flipped = !flipped; render(); };

$('mUndo').onclick = () => $('undoBtn').click();
$('mPrev').onclick = () => $('repPrev').click();
$('mNext').onclick = () => $('repNext').click();
$('mFlip').onclick = () => $('flip').click();
$('mReset').onclick = () => $('reset').click();

$('copyPgn').onclick = async () => {
  const pgn = toPGN(history, state);
  try{
    await navigator.clipboard.writeText(pgn);
    toast('Notasi PGN tersalin ke clipboard!');
  }catch{
    toast('Gagal menyalin otomatis. Coba di tab HTTPS/localhost.');
  }
};

$('promoCancel').onclick = () => {
  pendingPromo = null;
  $('promoModal').classList.remove('show');
  selected = null; legal = [];
  render();
};
$('overPlayAgain').onclick = () => resetGame(false);
$('overInspect').onclick = () => $('gameOverModal').classList.remove('show');

document.addEventListener('keydown', (e) => {
  if(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if(e.key === 'Escape' && pendingPromo){
    $('promoCancel').click();
  } else if(e.key === 'ArrowLeft'){
    e.preventDefault();
    $('repPrev').click();
  } else if(e.key === 'ArrowRight'){
    e.preventDefault();
    $('repNext').click();
  }
});

// Boot
applyTheme(boardTheme);
applyViewMode(viewMode);
updateSoundBtn();
resetGame(true);

})(typeof globalThis !== 'undefined' ? globalThis : window);
