import os
import sys

# Garantit que le dossier du projet est dans le PYTHONPATH lors de l'exécution des tests.
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)
