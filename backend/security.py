import bcrypt
from datetime import datetime, timedelta, timezone
from jose import jwt

# Lock for JWT. 
SECRET_KEY = "temp"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60


def get_password_hash(password):
    # 1. Change string to bytes
    pwd_bytes = password.encode('utf-8')
    
    # 2. Generate random "salt"
    salt = bcrypt.gensalt()
    
    # 3. Do password + "salt" through algorithm
    hashed_password = bcrypt.hashpw(pwd_bytes, salt)
    
    # 4. Change back result to a string
    return hashed_password.decode('utf-8')

def verify_password(plain_password: str, hashed_password):
    password_byte_enc = plain_password.encode('utf-8')
    hashed_password_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(password_byte_enc, hashed_password_bytes)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt