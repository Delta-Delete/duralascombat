"""Vérification locale en lecture seule après git fetch origin."""

import json
import subprocess
import sys


def git(*args):
    return subprocess.run(
        ["git", *args], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        check=True, encoding="utf-8"
    ).stdout.strip()


def reference(name):
    return git("rev-parse", "--verify", "refs/remotes/origin/" + name + "^{commit}")


def revision(commit):
    config = json.loads(git("show", commit + ":config.json"))
    return config["revision"], config["mode"]


def check():
    main, pages, dev, suivi = (reference(x) for x in
                               ("main", "gh-pages", "develop", "coordination"))
    if main != pages:
        sys.exit("Arrêt. main et gh-pages divergent. Vérifier la dernière publication.")
    if git("merge-base", main, dev) != main:
        sys.exit("Arrêt. develop ne contient pas la dernière version de main.")
    if not git("ls-tree", "--name-only", suivi, "--", "SUIVI.md"):
        sys.exit("Arrêt. Le tableau est introuvable sur coordination.")
    if git("ls-tree", "-r", "--name-only", dev, "--", "SUIVI.md", "audits/", "coordination/"):
        sys.exit("Arrêt. Des fichiers réservés au suivi figurent dans develop.")
    current, mode = revision(main)
    target, target_mode = revision(dev)
    print(f"Production V{current} ({mode}) · {main[:12]}")
    print(f"Développement V{target} ({target_mode}) · {dev[:12]}")
    changes = git("diff", "--name-status", main, dev)
    if not changes:
        print("Aucun changement à publier.")
        return
    print(changes)
    if mode != target_mode:
        print("Attention, le mode de diffusion change.")
    if current == target:
        print("Même révision. Si les ressources du HUD changent, revoir config.json.")
    print("Candidat à examiner. Aucun envoi effectué.")


if __name__ == "__main__":
    try:
        check()
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError) as error:
        sys.exit(f"Contrôle impossible. Vérifier le dépôt et les références origin. {error}")
