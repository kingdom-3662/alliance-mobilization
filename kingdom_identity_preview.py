"""Offline responsive character-family review. No external resources or AM scores."""
from collections import defaultdict
from html import escape

# Language-independent status and evidence values remain verbatim from the
# workbook; only the interface is translated. No claim is made about current
# ownership when the recorded period is unknown.
LABELS={
 "en":("Character families","Private review · not for publication","Main and secondary","Farms","Character family history","Unresolved or historical claims","Governor ID","Role","Recorded name","Status","Team","Former team","Individual operation","Joint operation","Unknown dates","More characters","No recorded claims","Character details","Main","Secondary","Farm","Unknown"),
 "de":("Charakterfamilien","Private Prüfung · nicht veröffentlichen","Haupt- und Nebencharaktere","Farmen","Historie der Charakterfamilie","Ungeklärte oder historische Angaben","Gouverneur-ID","Rolle","Erfasster Name","Status","Team","Ehemaliges Team","Individuelle Nutzung","Gemeinsame Nutzung","Unbekannte Daten","Weitere Charaktere","Keine erfassten Angaben","Charakterdetails","Hauptcharakter","Nebencharakter","Farm","Unbekannt"),
 "es":("Familias de personajes","Revisión privada · no publicar","Principales y secundarios","Granjas","Historial de la familia","Datos históricos o pendientes","ID de gobernador","Rol","Nombre registrado","Estado","Equipo","Antiguo equipo","Operación individual","Operación conjunta","Fechas desconocidas","Más personajes","Sin datos registrados","Detalles del personaje","Principal","Secundario","Granja","Desconocido"),
 "fr":("Familles de personnages","Révision privée · ne pas publier","Principaux et secondaires","Fermes","Historique de la famille","Informations historiques ou non résolues","ID du gouverneur","Rôle","Nom enregistré","Statut","Équipe","Ancienne équipe","Gestion individuelle","Gestion commune","Dates inconnues","Autres personnages","Aucune information enregistrée","Détails du personnage","Principal","Secondaire","Ferme","Inconnu"),
 "pl":("Rodziny postaci","Przegląd prywatny · nie publikować","Główne i dodatkowe","Farmy","Historia rodziny postaci","Dane historyczne lub nieustalone","ID gubernatora","Rola","Zapisana nazwa","Status","Zespół","Były zespół","Obsługa indywidualna","Obsługa wspólna","Nieznane daty","Więcej postaci","Brak zapisanych danych","Szczegóły postaci","Główna","Dodatkowa","Farma","Nieznana"),
}
CSS="""
:root{color-scheme:light dark;font:16px/1.5 system-ui,sans-serif}
body{max-width:1120px;margin:auto;padding:20px;overflow-wrap:anywhere}
h1,h2,h3{line-height:1.2} section,article{border:1px solid GrayText;border-radius:12px;padding:16px;margin-block:16px}
header p,.meta{color:GrayText} .layout{display:grid;grid-template-columns: minmax(0,1fr) minmax(0,1.35fr);gap:20px}
.feature{padding:12px;border:1px solid GrayText;border-radius:8px;margin-bottom:8px}
table{width:100%;border-collapse:collapse;table-layout:fixed} th,td{padding:8px;text-align:start;border-bottom:1px solid GrayText;vertical-align:top}
th:nth-child(2){width:28%} summary{cursor:pointer;padding:8px;min-height:44px;box-sizing:border-box} a{color:LinkText}
:focus-visible{outline:2px solid Highlight;outline-offset:3px}
@media(max-width:680px){body{padding:12px}.layout{grid-template-columns:1fr}section,article{padding:12px}th,td{padding:5px}}
"""
def e(value):
    return escape("" if value is None else str(value),quote=True)

def confirmed_role(r):
    s=r["Status"].lower()
    return ("confirmed" in s and "historical" not in s and "ownership unresolved" not in s
            and "transfer scope unresolved" not in s and "current unknown" not in s
            and r["Character ref"] is not None and r["Character ref"].isdecimal()
            and not r.get("Until"))

def render_preview(compiled, language="en"):
    l=LABELS[language]
    t=compiled["tables"]
    char={r["Character ref"]:r for r in t["Characters"]}
    by_player=defaultdict(list)
    by_char=defaultdict(list)
    for r in t["Character roles"]:
        by_player[r["Player ID"]].append(r)
        if r["Character ref"]:
            by_char[r["Character ref"]].append(r)
    teams={r["Team ID"]:r for r in t["Teams"]}
    members=defaultdict(list)
    for r in t["Team members"]:
        members[r["Player ID"]].append(r)
    operations=defaultdict(list)
    for r in t["Character operation"]:
        operations[r["Player ID"]].append(r)
    def role(r):
        return l[18+["main","secondary","farm","unknown"].index(r["Role"].lower())]
    def name(r):
        cid=r["Character ref"]
        return '<a href="#char-'+e(cid)+'"><bdi>'+e(r["Recorded name"])+'</bdi></a>' if cid in char else '<bdi>'+e(r["Recorded name"])+'</bdi>'
    def period(r):
        return (e(r.get("From")) or e(l[14]))+" — "+(e(r.get("Until")) or e(l[14]))
    def table(rows):
        if not rows:return "<p>"+e(l[16])+"</p>"
        def one(r):
            return "<tr><td>"+name(r)+"<div class=\"meta\">"+e(r["Status"])+" · "+period(r)+"</div></td><td>"+e(r["Character ref"] or "—")+"</td><td>"+e(role(r))+"</td></tr>"
        def block(batch):
            return "<table><thead><tr>"+''.join("<th scope=\"col\">"+e(l[i])+"</th>" for i in (8,6,7))+"</tr></thead><tbody>"+''.join(one(r) for r in batch)+"</tbody></table>"
        result=block(rows[:10])
        for i in range(10,len(rows),10):
            result+="<details><summary>"+e(l[15])+f" ({i+1}–{min(i+10,len(rows))})</summary>"+block(rows[i:i+10])+"</details>"
        return result
    out=['<!doctype html><html lang="'+e(language)+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+e(l[0])+'</title><style>'+CSS+'</style><body><header><h1>'+e(l[0])+'</h1><p>'+e(l[1])+'</p></header><main>']
    for p in t["Players"]:
        pid=p["Player ID"]; rows=by_player[pid]
        # Multiple competing claims are not silently resolved. Historical and
        # unconfirmed entries remain visible separately; dates stay explicit.
        active=[r for r in rows if confirmed_role(r)]
        featured=[r for r in active if r["Role"].lower() in {"main","secondary"}]
        farms=[r for r in active if r["Role"].lower()=="farm"]
        history=[r for r in rows if r not in featured and r not in farms]
        out.append('<section><h2><bdi>'+e(p["Player label"])+'</bdi></h2><p class="meta">'+e(p["Status"])+'</p>')
        for r in members[pid]:
            team=teams[r["Team ID"]]
            former=bool(team.get("Dissolved") or r.get("Until") or team["Status"].lower()=="dissolved")
            out.append("<p>"+e(l[11 if former else 10])+": <bdi>"+e(team["Team name"])+"</bdi> · "+period(r)+" · "+e(team["Status"])+"</p>")
        out.append('<div class="layout"><div><h3>'+e(l[2])+'</h3>')
        for r in featured:
            out.append('<div class="feature"><strong>'+name(r)+'</strong><div>'+e(role(r))+' · '+e(r["Character ref"] or "—")+'</div><div class="meta">'+e(r["Status"])+' · '+period(r)+'</div></div>')
        if not featured:out.append("<p>"+e(l[16])+"</p>")
        out.append('</div><div><h3>'+e(l[3])+'</h3>'+table(farms)+'</div></div>')
        if history or operations[pid]:
            out.append("<details><summary>"+e(l[4])+"</summary>")
            if history:
                out.append("<h3>"+e(l[5])+"</h3><ul>")
                for r in history:
                    out.append("<li>"+name(r)+" · "+e(role(r))+" · "+e(r["Status"])+" · "+period(r)+"</li>")
                out.append("</ul>")
            for r in operations[pid]:
                team=teams.get(r["Team ID"])
                former=team and (team.get("Dissolved") or team["Status"].lower()=="dissolved")
                label=l[11] if former else l[13 if r["Operation"]=="Joint" else 12]
                out.append("<p>"+e(label)+" · "+e(r["Character ref"])+" · "+e(r["Status"])+" · "+period(r)+"</p>")
            out.append("</details>")
        out.append("</section>")
    out.append("<h2>"+e(l[17])+"</h2>")
    changes=defaultdict(list)
    for r in t["Name changes"]:changes[r["Character ref"]].append(r)
    for cid,rows in by_char.items():
        if cid not in char:continue
        out.append('<article id="char-'+e(cid)+'"><h3><bdi>'+e(char[cid]["Latest observed name"])+'</bdi> · '+e(cid)+'</h3><ul>')
        for r in rows:
            out.append("<li><bdi>"+e(r["Recorded name"])+"</bdi> · "+e(r["Player ID"])+" · "+e(role(r))+" · "+e(r["Status"])+" · "+period(r)+"</li>")
        for r in changes[cid]:
            out.append("<li><bdi>"+e(r["Earlier observed name"])+"</bdi> → <bdi>"+e(r["Later observed name"])+"</bdi> · "+e(r["Status"])+"</li>")
        out.append("</ul></article>")
    out.append("</main></body></html>")
    return "".join(out)
