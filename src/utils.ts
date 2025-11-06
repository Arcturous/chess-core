import { Piece } from "./types";

export function fileRankToCoords(pos: string): [number, number] {
    const file = pos.charCodeAt(0) - 97; // a=0
    const rank = 8 - parseInt(pos[1]);   // rank 8=0 row
    return [rank, file];
}

export function coordsToFileRank(row: number, col: number): string {
    const file = String.fromCharCode(97 + col);
    const rank = (8 - row).toString();
    return file + rank;
}
