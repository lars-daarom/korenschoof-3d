# Korenschoof 3D

Interactief 3D-model van een ingerichte woning. Bekijk het op https://lars-daarom.github.io/korenschoof-3d/

`index.html` is het complete, zelfstandige bestand. De bron staat in `src/`, de scripts voor export, lichtberekening en samenstellen in `tools/`.

Zelf bouwen, vanuit de hoofdmap:

    npm i three@0.180.0 esbuild fflate
    pip install playwright embreex numpy scipy scikit-image fast-simplification
    mkdir -p out
    python3 tools/people.py && python3 tools/export.py && python3 tools/nav.py && python3 tools/bake.py 1 pui,std,uit && python3 tools/pack.py

Font: Allo, SIL Open Font License 1.1. 3D: three.js, MIT.
