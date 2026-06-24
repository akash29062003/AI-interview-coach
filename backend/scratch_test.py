import sys
import os

# Add root folder to path to allow absolute imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    print("Checking backend packages and imports...")
    from backend.database.database import engine, Base, SessionLocal
    from backend.models import models
    from backend.services import resume_service, ollama_service, pdf_service
    from backend.api import auth, interview
    print("[OK] All imports successful!")
    
    print("\nInitializing SQLite database schema...")
    Base.metadata.create_all(bind=engine)
    print("[OK] Database tables created successfully!")
    
    print("\nVerifying database session...")
    db = SessionLocal()
    # Simple query to check connection
    user_count = db.query(models.User).count()
    print(f"[OK] Connected to database! Users table is empty (count: {user_count}).")
    db.close()
    
    print("\nBackend Validation PASSED!")
    
except Exception as e:
    print(f"\n[FAILED] Validation FAILED: {str(e)}")
    sys.exit(1)
