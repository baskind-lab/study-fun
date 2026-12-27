#!/usr/bin/env python3
"""The recorded voice: every sentence of texts.json (tools/spoken-texts.mjs) that has no recording yet is said by Noa of BlueTTS.

Run after changing what the site reads:  pip install blue-onnx soundfile && python3 tools/voice.py texts.json <folder of the model>
The model is huggingface.co/notmax123/BlueV3-onnx (MIT; voices CC BY 4.0, LibriTTS-R). Needs ffmpeg.
Writes public/voice/*.ogg and src/device/recorded.json, and removes recordings of sentences that are gone.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from nikud_sounds import POINTED, read

ROOT = Path(__file__).parent.parent
OUT, LIST = ROOT / 'public/voice', ROOT / 'src/device/recorded.json'
RATE = 44100
# what is written short is said in full
SHORT = [('^100$', 'מאה'), (r'(?<!\d)1 ₪', 'שקל אחד'), ('₪', 'שקלים'), ('ס״מ', 'סנטימטר'), ('ק״מ', 'קילומטר'), ('ק״ג', 'קילוגרם'), ('מ״מ', 'מילימטר'), ('מ״ל', 'מיליליטר'), ('–', ','),
         (r'\s*_+', ','), (r'−(?=\d)', 'מינוס '), ('−', 'פחות'), (r'\+', 'ועוד'), ('×', 'כפול'), ('2³', 'שתיים בחזקת שלוש'), ('=', 'שָׁוֶה'),
         (r'(?<![\u05b0-\u05c7א-ת])\u05b4ים', 'אִים')]
# nouns whose ending misleads about their gender, and one of the same gender that a number is guessed by
LIKE = [('שָׁבוּעוֹת', 'יָמִים'), ('שָׁנִים', 'שָׁעוֹת')]
LETTERS = dict(zip('אבגדהוזחטיכלמנסעפצקרשת', (
    'אָלֶף בֵּית גִּימֶל דָּלֶת הֵא וָו זַיִן חֵית טֵית יוּד כָּף לָמֶד מֵם נוּן סָמֶךְ עַיִן פֵּא צָדִי קוּף רֵישׁ שִׁין תָּו').split()))
# words without nikud that the voice reads as other words, written as they should be said
MEANT = [(rf'(?<![א-ת״]){short}(?![א-ת״])', full) for short, full in {
    'אורי': 'אוּרִי', 'באמצע': 'בָּאֶמְצַע', 'ברכוש': 'בִּרְכוּשׁ', 'במאונך': 'בִּמְאוּנָךְ', 'הגבוהה': 'הַגְּבוֹהָה', 'בחום': 'בְּחוּם',
    'וחום(?= לשאריות)': 'וְחוּם', 'חום(?=[.]?$)': 'חוּם', 'לגדול(?=:)': 'לַגָּדוֹל', 'מהקטן': 'מֵהַקָּטָן', 'לכתה': 'לַכִּתָּה', 'לנורה': 'לַנּוּרָה',
    'נורה': 'נוּרָה', 'הנורה': 'הַנּוּרָה', 'ונורה': 'וְנוּרָה', 'מחול(?=[?)])': 'מֵחוֹל', 'מבודד': 'מְבוּדָד', 'מקיף': 'מַקִּיף', 'נהר(?= הירדן)': 'נְהַר',
    'נעם': 'נֹעַם', 'נראה': 'נִרְאָה', 'פריק': 'פָּרִיק', 'צדיה': 'צְדָדֶיהָ', 'קהה(?= זווית)': 'קְהֵה', 'קהה': 'קֵהָה', 'קטבי': 'קׇטְבֵּי',
    'שדרך': 'שֶׁדָּרַךְ', 'שמה(?= על)': 'שָׂמָה', 'תשע(?= עשרה)': 'תְּשַׁע', 'שבע(?= עשרה)': 'שְׁבַע', 'ארבע(?= עשרה)': 'אַרְבַּע',
    'מדבר(?=[?])': 'מִדְבָּר', 'לאכל': 'לֶאֱכֹל', 'ומגן(?= על)': 'וּמֵגֵן', 'לקיבה': 'לַקֵּבָה', 'אדים': 'אֵדִים', 'ובעבודה': 'וּבַעֲבוֹדָה',
    'ובמקום': 'וּבִמְקוֹם', 'ובאיזה': 'וּבְאֵיזֶה', 'חצי': 'חֵצִי', 'למשושה': 'לִמְשׁוּשֶּׁה', 'שבלי': 'שֶׁבְּלִי',
}.items()]


def start(model):
    global tts, reader
    os.environ['ORT_NUM_THREADS'] = '1'  # a voice on each core is quicker than all of them on one
    from blue_onnx import BlueTTS, TextProcessor
    tts = BlueTTS(onnx_dir=f'{model}/onnx', style_json=f'{model}/voices/noa.json')
    reader = TextProcessor(renikud_path=f'{model}/frontend/renikud/model.onnx')


def english(text):
    """How English is said; a letter, also when shown big and small (A a), by its name."""
    return re.sub('</?en>', '', reader.phonemize(re.sub(r'^([A-Z])( [a-z])?\.?$', r'\1', text), 'en'))


def sounds(text):
    """How Hebrew is said: by its nikud, and where there is none as the voice understands it."""
    for short, full in SHORT + MEANT:
        text = re.sub(short, full, text)
    text = re.sub("(?<![א-ת\u05b0-\u05c7'׳״])([א-ת])(?![א-ת\u05b0-\u05c7״־])[׳']?", lambda m: LETTERS[m[1]], text)
    numbers = not re.search('[א-ת]', text)  # are read as numbers only next to a word
    clear = f'מספר {text}' if numbers else text
    if POINTED.search(text):
        for noun, like in LIKE:
            clear = clear.replace(noun, like)
    guess = re.sub('</?he>', '', reader.phonemize(clear, 'he'))
    said = guess.split(' ', 1)[1] if numbers else read(text, guess) if POINTED.search(text) else guess
    said = re.sub(r'\b([lbk])־', r'\1e', said)  # בְּ־6 is "be-shesh"
    return re.sub(r'\b([lmbvkhʃ][aei])־', r'\1', said).replace('־', ' ')  # מ־6 is one word


def say(name, text):
    import numpy as np
    lang, said = ('en', english(text)) if re.search('[A-Za-z]', text) else ('he', sounds(text))
    sound = np.asarray(tts.synthesize(f'<{lang}>{said}</{lang}>', lang=lang, total_step=32, cfg_scale=3.0, text_is_phonemes=True)[0], np.float32).squeeze()
    loud = np.flatnonzero(np.abs(sound) > 0.01)  # without the silence around it
    sound = sound[max(0, loud[0] - RATE // 20): loud[-1] + RATE // 8]
    part = OUT / f'{name}.part'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1',
                    '-c:a', 'libopus', '-b:a', '32k', '-f', 'ogg', part], input=sound.tobytes(), check=True)
    part.rename(OUT / f'{name}.ogg')


if __name__ == '__main__':
    texts, model = json.loads(Path(sys.argv[1]).read_text()), sys.argv[2]
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.iterdir():
        if old.stem not in texts or old.suffix != '.ogg':
            old.unlink()
    todo = [(k, t) for k, t in texts.items() if not (OUT / f'{k}.ogg').exists()]
    with ProcessPoolExecutor(os.cpu_count(), initializer=start, initargs=(model,)) as pool:
        for i, _ in enumerate(pool.map(say, *zip(*todo)) if todo else []):
            if i % 100 == 0:
                print(i, '/', len(todo), flush=True)
    LIST.write_text(json.dumps(''.join(sorted(k[-5:] for k in texts))) + '\n')  # as src/device/voice.ts reads it
