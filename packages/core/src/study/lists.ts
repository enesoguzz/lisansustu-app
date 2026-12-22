// Sitedeki kelime listeleri. İçerik data/kelimeler klasöründedir (bkz. oradaki README).
import { WORD_LIST_FILES } from "./lists.generated";
import { parseWordList, type WordList } from "./word-list";

export const WORD_LISTS: WordList[] = Object.entries(WORD_LIST_FILES).map(([id, text]) => parseWordList(id, text).list);
