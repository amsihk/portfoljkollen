import bcrypt

def get_password_hash(password: str) -> str:
    # 1. Change string to bytes
    pwd_bytes = password.encode('utf-8')
    
    # 2. Generate random "salt"
    salt = bcrypt.gensalt()
    
    # 3. Do password + "salt" through algorithm
    hashed_password = bcrypt.hashpw(pwd_bytes, salt)
    
    # 4. Change back result to a string
    return hashed_password.decode('utf-8')