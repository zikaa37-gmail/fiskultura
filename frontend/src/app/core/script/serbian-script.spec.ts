import { toCyrillic, toLatin } from './serbian-script';

describe('toCyrillic', () => {
  it('prevodi latinicu sa dvoslovima i velikim slovima', () => {
    expect(toCyrillic('Fizičko vaspitanje u školi')).toBe('Физичко васпитање у школи');
    expect(toCyrillic('Ljubav, NJIVA i džemper')).toBe('Љубав, ЊИВА и џемпер');
    expect(toCyrillic('Đorđe Ćirić')).toBe('Ђорђе Ћирић');
  });

  it('ne dira linkove, mejlove, domene, strane reči i rimske brojeve', () => {
    expect(toCyrillic('Piši na info@fiskultura.rs ili https://fiskultura.rs/vesti')).toBe('Пиши на info@fiskultura.rs или https://fiskultura.rs/vesti');
    expect(toCyrillic('Pratite nas na Facebook i YouTube')).toBe('Пратите нас на Facebook и YouTube');
    expect(toCyrillic('učenici IV i VIII razreda')).toBe('ученици IV и VIII разреда');
    expect(toCyrillic('sajt skolskisport.rs')).toBe('сајт skolskisport.rs');
  });

  it('razdvaja dvoslove gde nisu jedno slovo', () => {
    expect(toCyrillic('injekcija i nadživeti')).toBe('инјекција и надживети');
    expect(toCyrillic('e-Dnevnik')).toBe('е-Дневник');
  });
});

describe('toLatin', () => {
  it('prevodi ćirilicu bez gubitka', () => {
    expect(toLatin('Пливање – информације и пријаве')).toBe('Plivanje – informacije i prijave');
    expect(toLatin('ЉУБАВ и Џемпер')).toBe('LJUBAV i Džemper');
    expect(toLatin('Fizičko')).toBe('Fizičko');
  });

  it('vraća isti tekst posle dva prevoda', () => {
    const text = 'Učenici osnovnih škola, takmičenje u džudou i šahu 12. decembra';
    expect(toLatin(toCyrillic(text))).toBe(text);
  });
});
