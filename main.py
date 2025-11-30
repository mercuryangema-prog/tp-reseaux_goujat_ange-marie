from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import json

app = FastAPI()

# Variables globales
counter = 0
ws_connections = []

# Monter le dossier static
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def get_index():
    """Servir la page HTML principale"""
    with open("static/index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

@app.get("/counter")
async def get_counter():
    """Récupérer la valeur actuelle du compteur"""
    return {"counterValue": counter}

@app.post("/increment")
async def increment():
    """Incrémenter le compteur"""
    global counter
    counter += 1
    return {"counterValue": counter}

@app.post("/decrement")
async def decrement():
    """Décrémenter le compteur"""
    global counter
    counter -= 1
    return {"counterValue": counter}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Gérer les connexions WebSocket pour les mises à jour en temps réel"""
    global counter
    global ws_connections
    
    await websocket.accept()
    ws_connections.append(websocket)
    
    # Envoyer la valeur initiale au nouveau client
    await websocket.send_text(json.dumps({"counterValue": counter}))
    
    print(f"Nouvelle connexion WebSocket. Total: {len(ws_connections)}")
    
    while True:
        try:
            # Recevoir l'action du client (1 pour incrémenter, -1 pour décrémenter)
            data = await websocket.receive_text()
            action = int(data)
            
            # Traitement de l'action sur la variable counter
            if action == 1:
                counter += 1
            elif action == -1:
                counter -= 1
            
            # Transmettre ce message à tous les WebSockets connectés
            print(f"Nouvelle valeur: {counter}")
            json_dumped = json.dumps({"counterValue": counter})
            
            # Envoyer à tous les clients connectés
            disconnected = []
            for ws in ws_connections:
                try:
                    await ws.send_text(json_dumped)
                except:
                    disconnected.append(ws)
            
            # Nettoyer les connexions mortes
            for ws in disconnected:
                if ws in ws_connections:
                    ws_connections.remove(ws)
                    
        except ValueError as e:
            print(f"Valeur invalide reçue: {e}")
        except TypeError as e:
            print(f"Erreur de type: {e}")
        except WebSocketDisconnect as e:
            print(f"Client déconnecté: {e}")
            if websocket in ws_connections:
                ws_connections.remove(websocket)
            break
        except Exception as e:
            print(f"Erreur: {e}")
            if websocket in ws_connections:
                ws_connections.remove(websocket)
            break

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)