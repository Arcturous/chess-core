export type PieceType = "king" | "queen" | "rook" | "bishop" | "knight" | "pawn";
export type PieceColor = "white" | "black";

export interface Piece {
    type: PieceType;
    color: PieceColor;
    position: string; // e.g., "e4"
    hasMoved?: boolean; // for castling/pawn first move
}

export type BoardState = (Piece | null)[][]; // 8x8 array

export interface Move {
    from: string;
    to: string;
    piece: Piece;
    captured?: Piece;
    promotion?: PieceType;
}

export interface GameOptions {
    initialPosition?: Piece[];
    vsAI?: boolean;
    aiLevel?: number; // 1 = easy, 2 = medium, 3 = hard
}
