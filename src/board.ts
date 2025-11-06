import { Piece, PieceType, PieceColor, BoardState } from "./types";
import { fileRankToCoords, coordsToFileRank } from "./utils";

export class Board {
    private board: (Piece | null)[][];

    constructor(initialPieces?: Piece[]) {
        this.board = Array.from({ length: 8 }, () => Array(8).fill(null));
        if (initialPieces) {
            for (const piece of initialPieces) {
                const [row, col] = fileRankToCoords(piece.position);
                this.board[row][col] = { ...piece }; // clone piece
            }
        }
    }

    getPieceAt(pos: string): Piece | null {
        const [row, col] = fileRankToCoords(pos);
        return this.board[row][col];
    }

    movePiece(from: string, to: string, promotion?: PieceType): boolean {
        const piece = this.getPieceAt(from);
        if (!piece || !this.isLegalMove(piece, from, to)) return false;

        const [fromRow, fromCol] = fileRankToCoords(from);
        const [toRow, toCol] = fileRankToCoords(to);
        const target = this.board[toRow][toCol];

        // Handle en passant capture
        if (piece.type === "pawn" && fromCol !== toCol && !target) {
            const epRow = piece.color === "white" ? toRow + 1 : toRow - 1;
            this.board[epRow][toCol] = null;
        }

        // Move the piece
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;
        piece.position = to;
        piece.hasMoved = true;

        // Handle pawn promotion
        if (piece.type === "pawn" && (toRow === 0 || toRow === 7)) {
            piece.type = promotion || "queen";
        }

        // Handle castling
        if (piece.type === "king" && Math.abs(toCol - fromCol) === 2) {
            // Kingside
            if (toCol === 6) {
                const rook = this.board[fromRow][7];
                if (rook) {
                    this.board[fromRow][5] = rook;
                    this.board[fromRow][7] = null;
                    rook.position = coordsToFileRank(fromRow, 5);
                    rook.hasMoved = true;
                }
            }
            // Queenside
            if (toCol === 2) {
                const rook = this.board[fromRow][0];
                if (rook) {
                    this.board[fromRow][3] = rook;
                    this.board[fromRow][0] = null;
                    rook.position = coordsToFileRank(fromRow, 3);
                    rook.hasMoved = true;
                }
            }
        }

        return true;
    }

    isLegalMove(piece: Piece, from: string, to: string): boolean {
        const [fromRow, fromCol] = fileRankToCoords(from);
        const [toRow, toCol] = fileRankToCoords(to);
        const target = this.board[toRow][toCol];

        if (target && target.color === piece.color) return false;

        const dRow = toRow - fromRow;
        const dCol = toCol - fromCol;

        switch (piece.type) {
            case "pawn":
                return this.isLegalPawnMove(piece, fromRow, fromCol, toRow, toCol);
            case "rook":
                return this.isLegalRookMove(fromRow, fromCol, toRow, toCol);
            case "bishop":
                return this.isLegalBishopMove(fromRow, fromCol, toRow, toCol);
            case "queen":
                return (
                    this.isLegalRookMove(fromRow, fromCol, toRow, toCol) ||
                    this.isLegalBishopMove(fromRow, fromCol, toRow, toCol)
                );
            case "king":
                return this.isLegalKingMove(piece, fromRow, fromCol, toRow, toCol);
            case "knight":
                return this.isLegalKnightMove(dRow, dCol);
            default:
                return false;
        }
    }

    private isLegalPawnMove(piece: Piece, fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
        const dir = piece.color === "white" ? -1 : 1;
        const target = this.board[toRow][toCol];

        // Forward move
        if (fromCol === toCol) {
            if (!target && toRow - fromRow === dir) return true;
            if (!piece.hasMoved && !target && toRow - fromRow === 2 * dir) {
                const intermediate = this.board[fromRow + dir][fromCol];
                return !intermediate;
            }
        }
        // Capture
        if (Math.abs(toCol - fromCol) === 1 && toRow - fromRow === dir) {
            if (target && target.color !== piece.color) return true;
            // En passant check
            // TODO: track last move for proper en passant
        }
        return false;
    }

    private isLegalRookMove(fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
        if (fromRow !== toRow && fromCol !== toCol) return false;
        return this.isPathClear(fromRow, fromCol, toRow, toCol);
    }

    private isLegalBishopMove(fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
        if (Math.abs(toRow - fromRow) !== Math.abs(toCol - fromCol)) return false;
        return this.isPathClear(fromRow, fromCol, toRow, toCol);
    }

    private isLegalKnightMove(dRow: number, dCol: number): boolean {
        return (Math.abs(dRow) === 2 && Math.abs(dCol) === 1) || (Math.abs(dRow) === 1 && Math.abs(dCol) === 2);
    }

    private isLegalKingMove(piece: Piece, fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
        const dRow = Math.abs(toRow - fromRow);
        const dCol = Math.abs(toCol - fromCol);

        // Normal one-square move
        if (dRow <= 1 && dCol <= 1) return true;

        // Castling
        if (!piece.hasMoved && dRow === 0 && dCol === 2) {
            // Check path and rook movement
            const row = fromRow;
            if (toCol === 6) {
                const rook = this.board[row][7];
                if (rook && !rook.hasMoved && this.isPathClear(row, fromCol, row, 7)) return true;
            } else if (toCol === 2) {
                const rook = this.board[row][0];
                if (rook && !rook.hasMoved && this.isPathClear(row, 0, row, fromCol)) return true;
            }
        }

        return false;
    }

    private isPathClear(fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
        const rowStep = toRow === fromRow ? 0 : toRow > fromRow ? 1 : -1;
        const colStep = toCol === fromCol ? 0 : toCol > fromCol ? 1 : -1;
        let r = fromRow + rowStep;
        let c = fromCol + colStep;
        while (r !== toRow || c !== toCol) {
            if (this.board[r][c]) return false;
            r += rowStep;
            c += colStep;
        }
        return true;
    }

    getState(): (Piece | null)[][] {
        // deep clone to avoid mutations
        return this.board.map(row =>
            row.map(piece => (piece ? { ...piece } : null))
        );
    }

    loadState(state: (Piece | null)[][]) {
        // deep clone again
        this.board = state.map(row =>
            row.map(piece => (piece ? { ...piece } : null))
        );
    }

    // Check/checkmate/stalemate detection
    isInCheck(color: PieceColor): boolean {
        const kingPos = this.findKing(color);
        if (!kingPos) return false;
        const [kingRow, kingCol] = fileRankToCoords(kingPos);

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.board[r][c];
                if (piece && piece.color !== color) {
                    if (this.isLegalMove(piece, coordsToFileRank(r, c), kingPos)) return true;
                }
            }
        }
        return false;
    }

    isCheckmate(color: PieceColor): boolean {
        if (!this.isInCheck(color)) return false;
        // Check if any legal move exists to escape
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.board[r][c];
                if (!piece || piece.color !== color) continue;
                for (let tr = 0; tr < 8; tr++) {
                    for (let tc = 0; tc < 8; tc++) {
                        const from = coordsToFileRank(r, c);
                        const to = coordsToFileRank(tr, tc);
                        const snapshot = this.getState();
                        if (this.movePiece(from, to)) {
                            if (!this.isInCheck(color)) {
                                this.loadState(snapshot);
                                return false;
                            }
                            this.loadState(snapshot);
                        }
                    }
                }
            }
        }
        return true;
    }

    private findKing(color: PieceColor): string | null {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.board[r][c];
                if (piece && piece.type === "king" && piece.color === color) {
                    return coordsToFileRank(r, c);
                }
            }
        }
        return null;
    }
}
