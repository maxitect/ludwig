/**
 * T328. Published "Which was the last move?" problems, used to measure how far the rules reach. They are not
 * content and are never seeded.
 *
 * Source: Werner Keym, "Chess Problems Out of the Box" (e-book, dieschwalbe.de), pages 38 to 40, diagrams read
 * from the rendered pages; composer, source and year are as that book gives them. The book numbers are kept.
 * Most ask also who is to move; the FEN here gives it, which makes each one easier than published.
 * `published` is the book's last move as a `retroKey`.
 */
export const CLASSICS = [
  {
    no: 124,
    composer: "H. August, V. Onitiu, O. Brennert, N. Høeg, T. R. Dawson",
    source: "Skakbladet 1924",
    fen: "8/8/8/8/P7/kP6/prP5/K7 w - - 0 1",
    published: "b4:a3:n::",
  },
  {
    no: 125,
    composer: "Niels Høeg",
    source: "Skakbladet 1924",
    fen: "8/8/8/8/1P6/kP6/2PP4/KBb5 b - - 0 1",
    published: "a2:b1:n::",
  },
  {
    no: 126,
    composer: "Theophilus Willcocks",
    source: "Die Schwalbe 1978",
    fen: "5kb1/2pRRp2/3ppKpp/8/8/8/8/8 w - - 0 1",
    published: "h7:g8:r::",
  },
  {
    no: 127,
    composer: "Istvan Gajdos",
    source: "problem 1957",
    fen: "1RK1kb2/1pRpppp1/b1p5/1p6/8/8/8/8 b - - 0 1",
    published: "a8:b8:q::",
  },
  {
    no: 128,
    composer: "Zdravko Maslar",
    source: "problem 1957",
    fen: "BR1rk3/1pKppRp1/1pp2p2/8/8/8/8/8 b - - 0 1",
    published: "c8:b8:q::",
  },
  {
    no: 129,
    composer: "Vojko Bartolovic, Rudolf Buljan",
    source: "problem 1957",
    fen: "k1bQ2b1/ppKppp1B/2p3p1/8/8/8/8/8 b - - 0 1",
    published: "f8:d8:q::",
  },
  {
    no: 130,
    composer: "Harold H. Cross",
    source: "Fairy Chess Review 1958",
    fen: "Q1n1Kb2/B1kppppp/1prp4/2p5/8/8/8/8 b - - 0 1",
    published: "b7:a8:q:u:",
  },
  {
    no: 131,
    composer: "Jan Mortensen",
    source: "Fairy Chess Review 1958",
    fen: "k1KQRb2/ppppp1p1/5p2/7p/8/8/8/8 b - - 0 1",
    published: "f7:e8:q:u:",
  },
  {
    no: 132,
    composer: "Werner Keym",
    source: "Die Schwalbe 1979",
    fen: "4nb1k/p1pppKpB/1p3pp1/8/8/8/8/8 b - - 0 1",
    published: "g8:h7:q::",
  },
  {
    no: 133,
    composer: "Luigi Ceriani",
    source: "problem 1951",
    fen: "3bkN1K/pppprp1p/4p1p1/8/8/8/8/8 b - - 0 1",
    published: "g8:h8:q::",
  },
  {
    no: 134,
    composer: "Werner Keym",
    source: "Die Schwalbe 1980",
    fen: "1K3nkn/pppp1prp/4p1p1/8/8/8/8/8 b - - 0 1",
    published: "a8:b8:q::",
  },
  {
    no: 135,
    composer: "Werner Keym",
    source: "Die Schwalbe 1990",
    fen: "n1k2Rn1/BppppKp1/1p3p1p/8/8/8/8/8 b - - 0 1",
    published: "e8:f7:q::",
  },
] as const;
