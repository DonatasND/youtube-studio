"""Черновые границы по моно PCM s16le 44100 Гц и русскому тексту.
Запуск: python EstimateSpeech.py audio.raw Script.md
Разделитель фраз — точка, !, ? или двоеточие. Числа развернуть в копии
текста по произношению. Вывод в сотых секунды. Проверять на слух:
эвристика не распознаёт речь и не проверяет совпадение слов.
"""
import re
import sys
import numpy as np


def regions(mask):
    return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)


def features(samples):
    x = samples[:len(samples)//441*441].reshape(-1, 441) / 32768.
    rms = 10*np.log10(1e-12+(x*x).mean(1))
    power = abs(np.fft.rfft(x*np.hanning(441)))**2
    total = power.sum(1)+1e-10
    high = power[:, 36:].sum(1)/total
    low = power[:, :4].sum(1)/total
    spec = np.sqrt(power/total[:, None])
    change = np.r_[0, 0, np.linalg.norm(spec[2:]-spec[:-2], axis=1)]
    return rms, high, low, change


def align(words, data):
    rms, high, low, change = data
    # Стоимость согласования по классам звуков и переходам спектра.
    noise = np.clip(high*3, 0, 1)
    quiet = np.clip((-rms-31)/17, 0, 1)
    sonorant = np.clip(low*1.6, 0, 1)
    costs = {
        'сшщжзцч': noise + quiet*.15,
        'пткбдг': quiet*.9 + noise*.28,
        'фх': quiet*.55 + noise*.55,
        'мнлрвй': sonorant*.7 + (1-noise)*.25 - quiet*.35,
        'аеёиоуыэюя': 1-noise-quiet*.8-sonorant*.5,
    }
    signs = {ch: v for chars, v in costs.items() for ch in chars}
    phones = [(i, c) for i, word in enumerate(words) for c in word.lower() if c in signs]
    n = len(rms)
    best = np.full(n+1, -np.inf)
    best[0] = 0
    links = []
    for j, (i, c) in enumerate(phones):
        vowel = c in 'аеёиоуыэюя'
        avg = (8 if vowel else 6)*n/(7*len(phones))
        end = j+1 == len(phones) or phones[j+1][0] != i
        integral = np.r_[0, np.cumsum(signs[c])]
        score = np.full((26, n+1), -np.inf)
        for k in range(1, min(n, 25)+1):
            score[k, k:] = best[:-k]+integral[k:]-integral[:-k]-1.25*((k-avg)/avg)**2
        links.append(score.argmax(0))
        best = score.max(0)+np.r_[change, 0]*(1.4 if end else .75)
    if not np.isfinite(best[n]):
        raise ValueError('Не найдена цепочка звуков')
    starts = [0]*len(words)
    for (i, _), link in zip(reversed(phones), reversed(links)):
        n -= int(link[n])
        starts[i] = n
    return starts


if __name__ == '__main__':
    data = features(np.fromfile(sys.argv[1], '<i2'))
    phrases = [s.strip() for s in re.split(r'[.!?:]+', open(sys.argv[2], encoding='utf-8-sig').read()) if s.strip()]
    silence = data[0] < -47
    gaps = [(a,b) for a,b in regions(silence) if b-a >= 29 and a and b < len(data[0])]
    if len(gaps)+1 != len(phrases):
        print(gaps)
        sys.exit(f'Несовпадение числа фраз: аудио {len(gaps)+1}, текст {len(phrases)}')
    active = np.flatnonzero(data[0] >= -45)
    for phrase, (_,a), (b,_) in zip(phrases, [(0,active[0])]+gaps, gaps+[(active[-1]+1,0)]):
        words = re.findall('[а-яё]+', phrase.lower())
        if re.search(r'[a-z0-9]', phrase.lower()) or not words:
            sys.exit('Требуется фонетическая запись кириллицей')
        starts = align(words, [v[a:b] for v in data])
        print(' '.join(f'{word}={a+t}' for word,t in zip(words,starts)), b)

