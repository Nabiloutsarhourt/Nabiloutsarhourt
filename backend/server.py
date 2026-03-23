from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'interprete_db')]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'interprete-secret-key-2024-very-secure')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 72

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security
security = HTTPBearer(auto_error=False)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ──────────────── MODELS ────────────────

class UserRegister(BaseModel):
    email: str
    password: str
    name: str
    role: str  # "client" or "interpreter"
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    phone: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class InterpreterProfileUpdate(BaseModel):
    languages: Optional[List[str]] = None
    specialties: Optional[List[str]] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    experience_years: Optional[int] = None
    hourly_rate: Optional[float] = None
    availability: Optional[List[str]] = None

class InterpreterProfileResponse(BaseModel):
    id: str
    user_id: str
    name: str
    email: str
    phone: Optional[str] = None
    languages: List[str] = []
    specialties: List[str] = []
    bio: str = ""
    location: str = ""
    experience_years: int = 0
    hourly_rate: float = 0.0
    availability: List[str] = []
    subscription_plan: str = "none"
    badge_verified: bool = False
    rating_avg: float = 0.0
    rating_count: int = 0
    created_at: str = ""

class MissionCreate(BaseModel):
    title: str
    description: str
    source_language: str
    target_language: str
    location: str
    date: str
    domain: str

class MissionResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    title: str
    description: str
    source_language: str
    target_language: str
    location: str
    date: str
    domain: str
    status: str
    responses_count: int = 0
    created_at: str

class MissionResponseCreate(BaseModel):
    message: str

class MissionResponseItem(BaseModel):
    id: str
    mission_id: str
    interpreter_id: str
    interpreter_name: str
    message: str
    status: str
    created_at: str

class ReviewCreate(BaseModel):
    interpreter_id: str
    mission_id: Optional[str] = None
    rating: int
    comment: str

class ReviewResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    interpreter_id: str
    rating: int
    comment: str
    created_at: str

class ConversationResponse(BaseModel):
    id: str
    other_user_id: str
    other_user_name: str
    other_user_role: str
    last_message: str = ""
    last_message_at: str = ""
    created_at: str

class MessageCreate(BaseModel):
    text: str

class MessageResponse(BaseModel):
    id: str
    conversation_id: str
    sender_id: str
    sender_name: str
    text: str
    created_at: str

class SubscriptionUpdate(BaseModel):
    plan: str  # "basic", "pro", "premium"

# ──────────────── HELPERS ────────────────

def create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    return jwt.encode({"sub": user_id, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Non authentifié")
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Token invalide")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token invalide")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Utilisateur non trouvé")
    return user

# ──────────────── AUTH ────────────────

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    if data.role not in ["client", "interpreter"]:
        raise HTTPException(status_code=400, detail="Rôle invalide")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": user_id,
        "email": data.email,
        "password_hash": pwd_context.hash(data.password),
        "name": data.name,
        "role": data.role,
        "phone": data.phone or "",
        "created_at": now
    }
    await db.users.insert_one(user_doc)
    
    if data.role == "interpreter":
        profile_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "languages": [],
            "specialties": [],
            "bio": "",
            "location": "",
            "experience_years": 0,
            "hourly_rate": 0.0,
            "availability": [],
            "subscription_plan": "none",
            "badge_verified": False,
            "rating_avg": 0.0,
            "rating_count": 0,
            "created_at": now
        }
        await db.interpreter_profiles.insert_one(profile_doc)
    
    token = create_token(user_id)
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=user_id, email=data.email, name=data.name, role=data.role, phone=data.phone, created_at=now)
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not pwd_context.verify(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    token = create_token(user["id"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=user["id"], email=user["email"], name=user["name"], role=user["role"], phone=user.get("phone"), created_at=user["created_at"])
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user=Depends(get_current_user)):
    return UserResponse(id=user["id"], email=user["email"], name=user["name"], role=user["role"], phone=user.get("phone"), created_at=user["created_at"])

# ──────────────── MISSIONS ────────────────

@api_router.post("/missions", response_model=MissionResponse)
async def create_mission(data: MissionCreate, user=Depends(get_current_user)):
    if user["role"] != "client":
        raise HTTPException(status_code=403, detail="Seuls les clients peuvent créer des missions")
    
    mission_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    mission_doc = {
        "id": mission_id,
        "client_id": user["id"],
        "client_name": user["name"],
        "title": data.title,
        "description": data.description,
        "source_language": data.source_language,
        "target_language": data.target_language,
        "location": data.location,
        "date": data.date,
        "domain": data.domain,
        "status": "open",
        "responses_count": 0,
        "created_at": now
    }
    await db.missions.insert_one(mission_doc)
    return MissionResponse(**{k: v for k, v in mission_doc.items() if k != "_id"})

@api_router.get("/missions", response_model=List[MissionResponse])
async def get_missions(status: Optional[str] = None, user=Depends(get_current_user)):
    query = {}
    if status:
        query["status"] = status
    missions = await db.missions.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [MissionResponse(**m) for m in missions]

@api_router.get("/missions/mine", response_model=List[MissionResponse])
async def get_my_missions(user=Depends(get_current_user)):
    if user["role"] == "client":
        missions = await db.missions.find({"client_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    else:
        responses = await db.mission_responses.find({"interpreter_id": user["id"]}, {"_id": 0}).to_list(100)
        mission_ids = [r["mission_id"] for r in responses]
        missions = await db.missions.find({"id": {"$in": mission_ids}}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [MissionResponse(**m) for m in missions]

@api_router.get("/missions/{mission_id}", response_model=MissionResponse)
async def get_mission(mission_id: str, user=Depends(get_current_user)):
    mission = await db.missions.find_one({"id": mission_id}, {"_id": 0})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission non trouvée")
    return MissionResponse(**mission)

@api_router.put("/missions/{mission_id}/status")
async def update_mission_status(mission_id: str, status: str, user=Depends(get_current_user)):
    mission = await db.missions.find_one({"id": mission_id}, {"_id": 0})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission non trouvée")
    if mission["client_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    await db.missions.update_one({"id": mission_id}, {"$set": {"status": status}})
    return {"message": "Statut mis à jour"}

# ──────────────── MISSION RESPONSES ────────────────

@api_router.post("/missions/{mission_id}/respond", response_model=MissionResponseItem)
async def respond_to_mission(mission_id: str, data: MissionResponseCreate, user=Depends(get_current_user)):
    if user["role"] != "interpreter":
        raise HTTPException(status_code=403, detail="Seuls les interprètes peuvent répondre")
    
    mission = await db.missions.find_one({"id": mission_id}, {"_id": 0})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission non trouvée")
    
    # Check subscription
    profile = await db.interpreter_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    if not profile or profile.get("subscription_plan") == "none":
        raise HTTPException(status_code=403, detail="Abonnement requis pour répondre aux missions")
    
    # Check basic plan limit (10/month)
    if profile.get("subscription_plan") == "basic":
        month_start = datetime.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
        count = await db.mission_responses.count_documents({
            "interpreter_id": user["id"],
            "created_at": {"$gte": month_start}
        })
        if count >= 10:
            raise HTTPException(status_code=403, detail="Limite de 10 missions/mois atteinte (plan Basic)")
    
    existing = await db.mission_responses.find_one({"mission_id": mission_id, "interpreter_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Vous avez déjà répondu à cette mission")
    
    resp_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    resp_doc = {
        "id": resp_id,
        "mission_id": mission_id,
        "interpreter_id": user["id"],
        "interpreter_name": user["name"],
        "message": data.message,
        "status": "pending",
        "created_at": now
    }
    await db.mission_responses.insert_one(resp_doc)
    await db.missions.update_one({"id": mission_id}, {"$inc": {"responses_count": 1}})
    
    return MissionResponseItem(**{k: v for k, v in resp_doc.items() if k != "_id"})

@api_router.get("/missions/{mission_id}/responses", response_model=List[MissionResponseItem])
async def get_mission_responses(mission_id: str, user=Depends(get_current_user)):
    responses = await db.mission_responses.find({"mission_id": mission_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [MissionResponseItem(**r) for r in responses]

# ──────────────── INTERPRETERS ────────────────

@api_router.get("/interpreters", response_model=List[InterpreterProfileResponse])
async def get_interpreters(
    language: Optional[str] = None,
    specialty: Optional[str] = None,
    location: Optional[str] = None,
    user=Depends(get_current_user)
):
    query = {}
    if language:
        query["languages"] = {"$in": [language]}
    if specialty:
        query["specialties"] = {"$in": [specialty]}
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    
    # Only show subscribed interpreters
    query["subscription_plan"] = {"$ne": "none"}
    
    profiles = await db.interpreter_profiles.find(query, {"_id": 0}).sort([
        ("rating_avg", -1)
    ]).to_list(100)
    
    # Sort by plan priority: premium > pro > basic
    plan_order = {"premium": 3, "pro": 2, "basic": 1, "none": 0}
    profiles.sort(key=lambda p: plan_order.get(p.get("subscription_plan", "none"), 0), reverse=True)
    
    result = []
    for p in profiles:
        user_doc = await db.users.find_one({"id": p["user_id"]}, {"_id": 0})
        if user_doc:
            result.append(InterpreterProfileResponse(
                id=p["id"],
                user_id=p["user_id"],
                name=user_doc["name"],
                email=user_doc["email"],
                phone=user_doc.get("phone"),
                languages=p.get("languages", []),
                specialties=p.get("specialties", []),
                bio=p.get("bio", ""),
                location=p.get("location", ""),
                experience_years=p.get("experience_years", 0),
                hourly_rate=p.get("hourly_rate", 0.0),
                availability=p.get("availability", []),
                subscription_plan=p.get("subscription_plan", "none"),
                badge_verified=p.get("badge_verified", False),
                rating_avg=p.get("rating_avg", 0.0),
                rating_count=p.get("rating_count", 0),
                created_at=p.get("created_at", "")
            ))
    return result

@api_router.get("/interpreters/{interpreter_id}", response_model=InterpreterProfileResponse)
async def get_interpreter(interpreter_id: str, user=Depends(get_current_user)):
    profile = await db.interpreter_profiles.find_one({"user_id": interpreter_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profil non trouvé")
    user_doc = await db.users.find_one({"id": profile["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return InterpreterProfileResponse(
        id=profile["id"],
        user_id=profile["user_id"],
        name=user_doc["name"],
        email=user_doc["email"],
        phone=user_doc.get("phone"),
        languages=profile.get("languages", []),
        specialties=profile.get("specialties", []),
        bio=profile.get("bio", ""),
        location=profile.get("location", ""),
        experience_years=profile.get("experience_years", 0),
        hourly_rate=profile.get("hourly_rate", 0.0),
        availability=profile.get("availability", []),
        subscription_plan=profile.get("subscription_plan", "none"),
        badge_verified=profile.get("badge_verified", False),
        rating_avg=profile.get("rating_avg", 0.0),
        rating_count=profile.get("rating_count", 0),
        created_at=profile.get("created_at", "")
    )

@api_router.put("/interpreters/profile", response_model=InterpreterProfileResponse)
async def update_interpreter_profile(data: InterpreterProfileUpdate, user=Depends(get_current_user)):
    if user["role"] != "interpreter":
        raise HTTPException(status_code=403, detail="Réservé aux interprètes")
    
    update_data = {k: v for k, v in data.dict().items() if v is not None}
    if update_data:
        await db.interpreter_profiles.update_one({"user_id": user["id"]}, {"$set": update_data})
    
    profile = await db.interpreter_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    return InterpreterProfileResponse(
        id=profile["id"],
        user_id=profile["user_id"],
        name=user["name"],
        email=user["email"],
        phone=user.get("phone"),
        languages=profile.get("languages", []),
        specialties=profile.get("specialties", []),
        bio=profile.get("bio", ""),
        location=profile.get("location", ""),
        experience_years=profile.get("experience_years", 0),
        hourly_rate=profile.get("hourly_rate", 0.0),
        availability=profile.get("availability", []),
        subscription_plan=profile.get("subscription_plan", "none"),
        badge_verified=profile.get("badge_verified", False),
        rating_avg=profile.get("rating_avg", 0.0),
        rating_count=profile.get("rating_count", 0),
        created_at=profile.get("created_at", "")
    )

# ──────────────── SUBSCRIPTIONS ────────────────

@api_router.get("/subscriptions/plans")
async def get_plans():
    return [
        {"id": "basic", "name": "Basic", "price": 9, "currency": "EUR", "features": ["10 missions/mois", "Profil visible", "Chat avec clients"]},
        {"id": "pro", "name": "Pro", "price": 19, "currency": "EUR", "features": ["Missions illimitées", "Visibilité normale", "Chat avec clients", "Statistiques"]},
        {"id": "premium", "name": "Premium", "price": 29, "currency": "EUR", "features": ["Missions illimitées", "Priorité résultats", "Badge Top Interprète", "Chat avec clients", "Statistiques avancées"]}
    ]

@api_router.post("/subscriptions/subscribe")
async def subscribe(data: SubscriptionUpdate, user=Depends(get_current_user)):
    if user["role"] != "interpreter":
        raise HTTPException(status_code=403, detail="Réservé aux interprètes")
    if data.plan not in ["basic", "pro", "premium"]:
        raise HTTPException(status_code=400, detail="Plan invalide")
    
    now = datetime.now(timezone.utc).isoformat()
    expires = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    
    await db.interpreter_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": {"subscription_plan": data.plan}}
    )
    
    sub_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "plan": data.plan,
        "status": "active",
        "started_at": now,
        "expires_at": expires
    }
    await db.subscriptions.insert_one(sub_doc)
    
    return {"message": f"Abonnement {data.plan} activé", "plan": data.plan, "expires_at": expires}

@api_router.get("/subscriptions/mine")
async def get_my_subscription(user=Depends(get_current_user)):
    if user["role"] != "interpreter":
        raise HTTPException(status_code=403, detail="Réservé aux interprètes")
    profile = await db.interpreter_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    sub = await db.subscriptions.find_one({"user_id": user["id"]}, {"_id": 0}, sort=[("started_at", -1)])
    return {
        "plan": profile.get("subscription_plan", "none") if profile else "none",
        "subscription": {k: v for k, v in sub.items() if k != "_id"} if sub else None
    }

# ──────────────── REVIEWS ────────────────

@api_router.post("/reviews", response_model=ReviewResponse)
async def create_review(data: ReviewCreate, user=Depends(get_current_user)):
    if user["role"] != "client":
        raise HTTPException(status_code=403, detail="Seuls les clients peuvent laisser un avis")
    
    review_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    review_doc = {
        "id": review_id,
        "client_id": user["id"],
        "client_name": user["name"],
        "interpreter_id": data.interpreter_id,
        "mission_id": data.mission_id or "",
        "rating": min(max(data.rating, 1), 5),
        "comment": data.comment,
        "created_at": now
    }
    await db.reviews.insert_one(review_doc)
    
    # Update interpreter rating
    reviews = await db.reviews.find({"interpreter_id": data.interpreter_id}, {"_id": 0}).to_list(1000)
    avg_rating = sum(r["rating"] for r in reviews) / len(reviews)
    await db.interpreter_profiles.update_one(
        {"user_id": data.interpreter_id},
        {"$set": {"rating_avg": round(avg_rating, 1), "rating_count": len(reviews)}}
    )
    
    return ReviewResponse(**{k: v for k, v in review_doc.items() if k != "_id"})

@api_router.get("/reviews/{interpreter_id}", response_model=List[ReviewResponse])
async def get_reviews(interpreter_id: str, user=Depends(get_current_user)):
    reviews = await db.reviews.find({"interpreter_id": interpreter_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [ReviewResponse(**r) for r in reviews]

# ──────────────── CHAT ────────────────

@api_router.post("/conversations")
async def create_or_get_conversation(other_user_id: str, user=Depends(get_current_user)):
    existing = await db.conversations.find_one({
        "$or": [
            {"participant_1": user["id"], "participant_2": other_user_id},
            {"participant_1": other_user_id, "participant_2": user["id"]}
        ]
    }, {"_id": 0})
    
    if existing:
        return {"id": existing["id"]}
    
    conv_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    conv_doc = {
        "id": conv_id,
        "participant_1": user["id"],
        "participant_2": other_user_id,
        "last_message": "",
        "last_message_at": now,
        "created_at": now
    }
    await db.conversations.insert_one(conv_doc)
    return {"id": conv_id}

@api_router.get("/conversations", response_model=List[ConversationResponse])
async def get_conversations(user=Depends(get_current_user)):
    convs = await db.conversations.find({
        "$or": [
            {"participant_1": user["id"]},
            {"participant_2": user["id"]}
        ]
    }, {"_id": 0}).sort("last_message_at", -1).to_list(100)
    
    result = []
    for c in convs:
        other_id = c["participant_2"] if c["participant_1"] == user["id"] else c["participant_1"]
        other_user = await db.users.find_one({"id": other_id}, {"_id": 0})
        if other_user:
            result.append(ConversationResponse(
                id=c["id"],
                other_user_id=other_id,
                other_user_name=other_user["name"],
                other_user_role=other_user["role"],
                last_message=c.get("last_message", ""),
                last_message_at=c.get("last_message_at", ""),
                created_at=c["created_at"]
            ))
    return result

@api_router.post("/conversations/{conversation_id}/messages", response_model=MessageResponse)
async def send_message(conversation_id: str, data: MessageCreate, user=Depends(get_current_user)):
    conv = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation non trouvée")
    
    if user["id"] not in [conv["participant_1"], conv["participant_2"]]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    msg_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    msg_doc = {
        "id": msg_id,
        "conversation_id": conversation_id,
        "sender_id": user["id"],
        "sender_name": user["name"],
        "text": data.text,
        "created_at": now
    }
    await db.messages.insert_one(msg_doc)
    
    await db.conversations.update_one(
        {"id": conversation_id},
        {"$set": {"last_message": data.text, "last_message_at": now}}
    )
    
    return MessageResponse(**{k: v for k, v in msg_doc.items() if k != "_id"})

@api_router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
async def get_messages(conversation_id: str, user=Depends(get_current_user)):
    conv = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation non trouvée")
    
    if user["id"] not in [conv["participant_1"], conv["participant_2"]]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    messages = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return [MessageResponse(**m) for m in messages]

# ──────────────── STATS ────────────────

@api_router.get("/stats/interpreter")
async def get_interpreter_stats(user=Depends(get_current_user)):
    if user["role"] != "interpreter":
        raise HTTPException(status_code=403, detail="Réservé aux interprètes")
    
    responses_count = await db.mission_responses.count_documents({"interpreter_id": user["id"]})
    reviews = await db.reviews.find({"interpreter_id": user["id"]}, {"_id": 0}).to_list(1000)
    profile = await db.interpreter_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    
    return {
        "responses_count": responses_count,
        "reviews_count": len(reviews),
        "rating_avg": profile.get("rating_avg", 0) if profile else 0,
        "subscription_plan": profile.get("subscription_plan", "none") if profile else "none"
    }

# ──────────────── SEED DATA ────────────────

@api_router.post("/seed")
async def seed_data():
    """Seed demo data for testing"""
    # Check if already seeded
    existing = await db.users.find_one({"email": "client@demo.fr"})
    if existing:
        return {"message": "Données déjà initialisées"}
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Create demo client
    client_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": client_id, "email": "client@demo.fr",
        "password_hash": pwd_context.hash("demo123"),
        "name": "Marie Dupont", "role": "client", "phone": "+33612345678", "created_at": now
    })
    
    # Create demo interpreters
    interpreters_data = [
        {"name": "Jean Martin", "email": "jean@demo.fr", "languages": ["Français", "Anglais", "Espagnol"], "specialties": ["Juridique", "Médical"], "bio": "Interprète certifié avec 10 ans d'expérience en traduction juridique et médicale.", "location": "Paris", "experience_years": 10, "hourly_rate": 65.0, "plan": "premium"},
        {"name": "Sophie Laurent", "email": "sophie@demo.fr", "languages": ["Français", "Allemand", "Italien"], "specialties": ["Technique", "Commerce"], "bio": "Spécialisée dans la traduction technique et commerciale pour les entreprises.", "location": "Lyon", "experience_years": 7, "hourly_rate": 55.0, "plan": "pro"},
        {"name": "Ahmed Benali", "email": "ahmed@demo.fr", "languages": ["Français", "Arabe", "Anglais"], "specialties": ["Diplomatique", "Conférence"], "bio": "Interprète de conférence certifié, spécialisé en relations internationales.", "location": "Marseille", "experience_years": 12, "hourly_rate": 75.0, "plan": "premium"},
        {"name": "Yuki Tanaka", "email": "yuki@demo.fr", "languages": ["Français", "Japonais", "Anglais"], "specialties": ["Technique", "Affaires"], "bio": "Bilingue franco-japonaise, experte en traduction d'affaires et technique.", "location": "Paris", "experience_years": 5, "hourly_rate": 60.0, "plan": "basic"},
    ]
    
    interpreter_ids = []
    for interp in interpreters_data:
        uid = str(uuid.uuid4())
        interpreter_ids.append(uid)
        await db.users.insert_one({
            "id": uid, "email": interp["email"],
            "password_hash": pwd_context.hash("demo123"),
            "name": interp["name"], "role": "interpreter", "phone": "", "created_at": now
        })
        await db.interpreter_profiles.insert_one({
            "id": str(uuid.uuid4()), "user_id": uid,
            "languages": interp["languages"], "specialties": interp["specialties"],
            "bio": interp["bio"], "location": interp["location"],
            "experience_years": interp["experience_years"], "hourly_rate": interp["hourly_rate"],
            "availability": ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"],
            "subscription_plan": interp["plan"], "badge_verified": interp["plan"] == "premium",
            "rating_avg": round(3.5 + (hash(interp["name"]) % 15) / 10, 1), "rating_count": 5 + hash(interp["name"]) % 20,
            "created_at": now
        })
    
    # Create demo missions
    missions_data = [
        {"title": "Traduction réunion d'affaires", "description": "Besoin d'un interprète pour une réunion avec des partenaires anglais. Durée estimée : 2h.", "source": "Français", "target": "Anglais", "location": "Paris - La Défense", "date": "2026-03-15", "domain": "Affaires"},
        {"title": "Interprétation conférence médicale", "description": "Conférence internationale sur les innovations médicales. Interprétation simultanée requise.", "source": "Français", "target": "Allemand", "location": "Lyon - Centre de congrès", "date": "2026-03-20", "domain": "Médical"},
        {"title": "Accompagnement visite usine", "description": "Visite d'une délégation japonaise dans notre usine. Traduction technique requise.", "source": "Français", "target": "Japonais", "location": "Toulouse", "date": "2026-04-01", "domain": "Technique"},
    ]
    
    for m in missions_data:
        await db.missions.insert_one({
            "id": str(uuid.uuid4()), "client_id": client_id, "client_name": "Marie Dupont",
            "title": m["title"], "description": m["description"],
            "source_language": m["source"], "target_language": m["target"],
            "location": m["location"], "date": m["date"], "domain": m["domain"],
            "status": "open", "responses_count": 0, "created_at": now
        })
    
    # Create some reviews
    for i, iid in enumerate(interpreter_ids[:2]):
        await db.reviews.insert_one({
            "id": str(uuid.uuid4()), "client_id": client_id, "client_name": "Marie Dupont",
            "interpreter_id": iid, "mission_id": "", "rating": 4 + (i % 2),
            "comment": "Excellent interprète, très professionnel et ponctuel." if i == 0 else "Très bonne prestation, je recommande vivement.",
            "created_at": now
        })
    
    return {"message": "Données de démonstration créées", "client_email": "client@demo.fr", "interpreter_email": "jean@demo.fr", "password": "demo123"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
