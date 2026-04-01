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
    siret: Optional[str] = None
    company_name: Optional[str] = None
    can_invoice: Optional[bool] = False
    client_type: Optional[str] = None  # "entreprise", "tourisme", "particulier"

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    phone: Optional[str] = None
    siret: Optional[str] = None
    company_name: Optional[str] = None
    can_invoice: Optional[bool] = False
    client_type: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class InterpreterProfileUpdate(BaseModel):
    languages: Optional[List[str]] = None
    specialties: Optional[List[str]] = None
    service_types: Optional[List[str]] = None
    target_audiences: Optional[List[str]] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    experience_years: Optional[int] = None
    hourly_rate: Optional[float] = None
    availability: Optional[List[str]] = None
    siret: Optional[str] = None
    company_name: Optional[str] = None
    can_invoice: Optional[bool] = None

class InterpreterProfileResponse(BaseModel):
    id: str
    user_id: str
    name: str
    email: str
    phone: Optional[str] = None
    languages: List[str] = []
    specialties: List[str] = []
    service_types: List[str] = []
    target_audiences: List[str] = []
    bio: str = ""
    location: str = ""
    experience_years: int = 0
    hourly_rate: float = 0.0
    availability: List[str] = []
    subscription_plan: str = "none"
    badge_verified: bool = False
    rating_avg: float = 0.0
    rating_count: int = 0
    siret: str = ""
    company_name: str = ""
    can_invoice: bool = False
    created_at: str = ""

class MissionCreate(BaseModel):
    title: str
    description: str
    source_language: str
    target_language: str
    location: str
    date: str
    domain: str
    service_type: str = ""
    target_audience: str = ""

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
    service_type: str = ""
    target_audience: str = ""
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
        "siret": data.siret or "",
        "company_name": data.company_name or "",
        "can_invoice": data.can_invoice or False,
        "client_type": data.client_type or "",
        "created_at": now
    }
    await db.users.insert_one(user_doc)
    
    if data.role == "interpreter":
        profile_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "languages": [],
            "specialties": [],
            "service_types": [],
            "target_audiences": [],
            "bio": "",
            "location": "",
            "experience_years": 0,
            "hourly_rate": 0.0,
            "availability": [],
            "subscription_plan": "none",
            "badge_verified": False,
            "rating_avg": 0.0,
            "rating_count": 0,
            "siret": data.siret or "",
            "company_name": data.company_name or "",
            "can_invoice": data.can_invoice or False,
            "created_at": now
        }
        await db.interpreter_profiles.insert_one(profile_doc)
    
    token = create_token(user_id)
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=user_id, email=data.email, name=data.name, role=data.role, phone=data.phone, siret=data.siret, company_name=data.company_name, can_invoice=data.can_invoice, client_type=data.client_type, created_at=now)
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not pwd_context.verify(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    token = create_token(user["id"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=user["id"], email=user["email"], name=user["name"], role=user["role"], phone=user.get("phone"), siret=user.get("siret"), company_name=user.get("company_name"), can_invoice=user.get("can_invoice", False), client_type=user.get("client_type"), created_at=user["created_at"])
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user=Depends(get_current_user)):
    return UserResponse(id=user["id"], email=user["email"], name=user["name"], role=user["role"], phone=user.get("phone"), siret=user.get("siret"), company_name=user.get("company_name"), can_invoice=user.get("can_invoice", False), client_type=user.get("client_type"), created_at=user["created_at"])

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
        "service_type": data.service_type or "",
        "target_audience": data.target_audience or "",
        "status": "open",
        "responses_count": 0,
        "created_at": now
    }
    await db.missions.insert_one(mission_doc)
    return MissionResponse(**{k: v for k, v in mission_doc.items() if k != "_id"})

@api_router.get("/missions", response_model=List[MissionResponse])
async def get_missions(status: Optional[str] = None, service_type: Optional[str] = None, domain: Optional[str] = None, user=Depends(get_current_user)):
    query = {}
    if status:
        query["status"] = status
    if service_type:
        query["service_type"] = service_type
    if domain:
        query["domain"] = domain
    missions = await db.missions.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [MissionResponse(**{k: v for k, v in m.items() if k in MissionResponse.__fields__}) for m in missions]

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
    service_type: Optional[str] = None,
    user=Depends(get_current_user)
):
    query = {}
    if language:
        query["languages"] = {"$in": [language]}
    if specialty:
        query["specialties"] = {"$in": [specialty]}
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if service_type:
        query["service_types"] = {"$in": [service_type]}
    
    # Only show subscribed interpreters
    query["subscription_plan"] = {"$ne": "none"}
    
    profiles = await db.interpreter_profiles.find(query, {"_id": 0}).sort([
        ("rating_avg", -1)
    ]).to_list(100)
    
    # Sort by plan priority: premium > pro > basic
    plan_order = {"premium": 3, "pro": 2, "basic": 1, "none": 0}
    profiles.sort(key=lambda p: plan_order.get(p.get("subscription_plan", "none"), 0), reverse=True)
    
    # Batch fetch all users to avoid N+1 queries
    user_ids = [p["user_id"] for p in profiles]
    users_list = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0}).to_list(len(user_ids))
    users_map = {u["id"]: u for u in users_list}
    
    result = []
    for p in profiles:
        user_doc = users_map.get(p["user_id"])
        if user_doc:
            result.append(_build_profile_response(p, user_doc))
    return result

def _build_profile_response(p: dict, user_doc: dict) -> InterpreterProfileResponse:
    return InterpreterProfileResponse(
        id=p["id"],
        user_id=p["user_id"],
        name=user_doc["name"],
        email=user_doc["email"],
        phone=user_doc.get("phone"),
        languages=p.get("languages", []),
        specialties=p.get("specialties", []),
        service_types=p.get("service_types", []),
        target_audiences=p.get("target_audiences", []),
        bio=p.get("bio", ""),
        location=p.get("location", ""),
        experience_years=p.get("experience_years", 0),
        hourly_rate=p.get("hourly_rate", 0.0),
        availability=p.get("availability", []),
        subscription_plan=p.get("subscription_plan", "none"),
        badge_verified=p.get("badge_verified", False),
        rating_avg=p.get("rating_avg", 0.0),
        rating_count=p.get("rating_count", 0),
        siret=p.get("siret", ""),
        company_name=p.get("company_name", ""),
        can_invoice=p.get("can_invoice", False),
        created_at=p.get("created_at", "")
    )

@api_router.get("/interpreters/{interpreter_id}", response_model=InterpreterProfileResponse)
async def get_interpreter(interpreter_id: str, user=Depends(get_current_user)):
    profile = await db.interpreter_profiles.find_one({"user_id": interpreter_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profil non trouvé")
    user_doc = await db.users.find_one({"id": profile["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return _build_profile_response(profile, user_doc)

@api_router.put("/interpreters/profile", response_model=InterpreterProfileResponse)
async def update_interpreter_profile(data: InterpreterProfileUpdate, user=Depends(get_current_user)):
    if user["role"] != "interpreter":
        raise HTTPException(status_code=403, detail="Réservé aux interprètes")
    
    update_data = {k: v for k, v in data.dict().items() if v is not None}
    if update_data:
        await db.interpreter_profiles.update_one({"user_id": user["id"]}, {"$set": update_data})
    
    profile = await db.interpreter_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    return _build_profile_response(profile, user)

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
    
    # Update interpreter rating using aggregation pipeline (efficient)
    pipeline = [
        {"$match": {"interpreter_id": data.interpreter_id}},
        {"$group": {"_id": None, "avg_rating": {"$avg": "$rating"}, "count": {"$sum": 1}}}
    ]
    agg_result = await db.reviews.aggregate(pipeline).to_list(1)
    if agg_result:
        avg_rating = round(agg_result[0]["avg_rating"], 1)
        count = agg_result[0]["count"]
        await db.interpreter_profiles.update_one(
            {"user_id": data.interpreter_id},
            {"$set": {"rating_avg": avg_rating, "rating_count": count}}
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
    
    # Batch fetch all other users to avoid N+1 queries
    other_ids = []
    for c in convs:
        other_id = c["participant_2"] if c["participant_1"] == user["id"] else c["participant_1"]
        other_ids.append(other_id)
    
    if other_ids:
        other_users = await db.users.find({"id": {"$in": other_ids}}, {"_id": 0}).to_list(len(other_ids))
        users_map = {u["id"]: u for u in other_users}
    else:
        users_map = {}
    
    result = []
    for c in convs:
        other_id = c["participant_2"] if c["participant_1"] == user["id"] else c["participant_1"]
        other_user = users_map.get(other_id)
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
        "name": "Marie Dupont", "role": "client", "phone": "+33612345678",
        "client_type": "entreprise", "siret": "", "company_name": "Dupont & Associés",
        "can_invoice": False, "created_at": now
    })
    
    # Create demo interpreters
    interpreters_data = [
        {"name": "Jean Martin", "email": "jean@demo.fr", "languages": ["Français", "Anglais", "Espagnol"], "specialties": ["Juridique", "Médical"], "service_types": ["interpretation", "assermentee", "traduction"], "target_audiences": ["entreprise", "particulier"], "bio": "Interprète assermenté avec 10 ans d'expérience en traduction juridique et médicale. Certifié près la Cour d'Appel de Paris.", "location": "Paris", "experience_years": 10, "hourly_rate": 65.0, "plan": "premium", "siret": "123 456 789 00012", "company_name": "Martin Traductions"},
        {"name": "Sophie Laurent", "email": "sophie@demo.fr", "languages": ["Français", "Allemand", "Italien"], "specialties": ["Technique", "Commercial", "Ingénierie"], "service_types": ["traduction", "interpretation", "formateur"], "target_audiences": ["entreprise", "tourisme"], "bio": "Spécialisée dans la traduction technique et commerciale. Formatrice en allemand des affaires pour les entreprises.", "location": "Lyon", "experience_years": 7, "hourly_rate": 55.0, "plan": "pro", "siret": "987 654 321 00034", "company_name": "SL Langues"},
        {"name": "Ahmed Benali", "email": "ahmed@demo.fr", "languages": ["Français", "Arabe", "Anglais"], "specialties": ["Diplomatique", "Conférence", "Commercial"], "service_types": ["interpretation", "guide", "traduction"], "target_audiences": ["entreprise", "tourisme", "particulier"], "bio": "Interprète de conférence certifié AIIC, spécialisé en relations internationales et accompagnement de délégations.", "location": "Marseille", "experience_years": 12, "hourly_rate": 75.0, "plan": "premium", "siret": "456 789 012 00056", "company_name": "Benali Consulting"},
        {"name": "Yuki Tanaka", "email": "yuki@demo.fr", "languages": ["Français", "Japonais", "Anglais"], "specialties": ["Technique", "Commercial", "Tourisme"], "service_types": ["traduction", "interpretation", "guide"], "target_audiences": ["entreprise", "tourisme", "particulier"], "bio": "Bilingue franco-japonaise, experte en traduction d'affaires et guide interprète pour les délégations japonaises.", "location": "Paris", "experience_years": 5, "hourly_rate": 60.0, "plan": "basic", "siret": "", "company_name": ""},
        {"name": "Clara Moretti", "email": "clara@demo.fr", "languages": ["Français", "LSF (Langue des Signes)", "Italien"], "specialties": ["Médical", "Éducation", "Juridique"], "service_types": ["lsf", "interpretation", "formateur"], "target_audiences": ["entreprise", "particulier"], "bio": "Interprète en Langue des Signes Française certifiée. Spécialisée dans l'accessibilité médicale et juridique.", "location": "Bordeaux", "experience_years": 8, "hourly_rate": 70.0, "plan": "pro", "siret": "321 654 987 00078", "company_name": "Signes & Sens"},
        {"name": "Pierre Duval", "email": "pierre@demo.fr", "languages": ["Français", "Anglais", "Portugais"], "specialties": ["Tourisme", "Commercial", "Marketing"], "service_types": ["guide", "interpretation", "traduction"], "target_audiences": ["tourisme", "particulier"], "bio": "Guide-interprète touristique agréé. 6 ans d'expérience en accompagnement de groupes internationaux à travers la France.", "location": "Nice", "experience_years": 6, "hourly_rate": 50.0, "plan": "pro", "siret": "654 321 098 00090", "company_name": "Duval Tours"},
    ]
    
    interpreter_ids = []
    for interp in interpreters_data:
        uid = str(uuid.uuid4())
        interpreter_ids.append(uid)
        await db.users.insert_one({
            "id": uid, "email": interp["email"],
            "password_hash": pwd_context.hash("demo123"),
            "name": interp["name"], "role": "interpreter", "phone": "",
            "siret": interp.get("siret", ""), "company_name": interp.get("company_name", ""),
            "can_invoice": bool(interp.get("siret")), "created_at": now
        })
        await db.interpreter_profiles.insert_one({
            "id": str(uuid.uuid4()), "user_id": uid,
            "languages": interp["languages"], "specialties": interp["specialties"],
            "service_types": interp.get("service_types", []),
            "target_audiences": interp.get("target_audiences", []),
            "bio": interp["bio"], "location": interp["location"],
            "experience_years": interp["experience_years"], "hourly_rate": interp["hourly_rate"],
            "availability": ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"],
            "subscription_plan": interp["plan"], "badge_verified": interp["plan"] == "premium",
            "rating_avg": round(3.5 + (hash(interp["name"]) % 15) / 10, 1), "rating_count": 5 + hash(interp["name"]) % 20,
            "siret": interp.get("siret", ""), "company_name": interp.get("company_name", ""),
            "can_invoice": bool(interp.get("siret")),
            "created_at": now
        })
    
    # Create demo missions
    missions_data = [
        {"title": "Traduction réunion d'affaires", "description": "Besoin d'un interprète pour une réunion avec des partenaires anglais. Durée estimée : 2h.", "source": "Français", "target": "Anglais", "location": "Paris - La Défense", "date": "2026-03-15", "domain": "Affaires", "service_type": "interpretation", "target_audience": "entreprise"},
        {"title": "Traduction assermentée - Acte notarié", "description": "Traduction assermentée d'un acte notarié du français vers l'allemand. Document de 15 pages.", "source": "Français", "target": "Allemand", "location": "Lyon", "date": "2026-03-20", "domain": "Juridique", "service_type": "assermentee", "target_audience": "particulier"},
        {"title": "Guide touristique - Délégation japonaise", "description": "Accompagnement d'une délégation japonaise pour une visite de 3 jours à Paris (musées, gastronomie, patrimoine).", "source": "Français", "target": "Japonais", "location": "Paris", "date": "2026-04-01", "domain": "Tourisme", "service_type": "guide", "target_audience": "tourisme"},
        {"title": "Interprétation conférence médicale", "description": "Conférence internationale sur les innovations médicales. Interprétation simultanée requise pour 200 participants.", "source": "Français", "target": "Arabe", "location": "Marseille - Palais des Congrès", "date": "2026-04-10", "domain": "Médical", "service_type": "interpretation", "target_audience": "entreprise"},
        {"title": "Formation anglais des affaires", "description": "Formation de 5 jours en anglais des affaires pour une équipe de 10 commerciaux.", "source": "Français", "target": "Anglais", "location": "Toulouse", "date": "2026-04-15", "domain": "Commercial", "service_type": "formateur", "target_audience": "entreprise"},
        {"title": "Interprète LSF - Conférence accessibilité", "description": "Besoin d'un interprète en Langue des Signes pour une conférence sur l'accessibilité numérique.", "source": "Français", "target": "LSF (Langue des Signes)", "location": "Bordeaux - Centre de congrès", "date": "2026-04-20", "domain": "Technique", "service_type": "lsf", "target_audience": "entreprise"},
    ]
    
    for m in missions_data:
        await db.missions.insert_one({
            "id": str(uuid.uuid4()), "client_id": client_id, "client_name": "Marie Dupont",
            "title": m["title"], "description": m["description"],
            "source_language": m["source"], "target_language": m["target"],
            "location": m["location"], "date": m["date"], "domain": m["domain"],
            "service_type": m.get("service_type", ""), "target_audience": m.get("target_audience", ""),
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
