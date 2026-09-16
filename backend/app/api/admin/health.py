from typing import Optional
from fastapi import APIRouter, Depends, Body
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import require_permission, require_any_permission
from app.services.health_service import (
    check_system_health,
    test_provider_connection,
    test_all_providers,
    record_system_error,
    get_recent_system_error_logs,
)

router = APIRouter(prefix="/health", tags=["Admin System Health"])

@router.get("")
@router.get("/summary")
def get_admin_system_health(
    admin = Depends(require_any_permission(["system.health", "dashboard.read"])),
    db: Session = Depends(get_db)
):
    health = check_system_health(db)
    return {
        "success": True,
        "data": health
    }

@router.get("/critical-check")
def check_critical_health_errors(
    admin = Depends(require_any_permission(["system.health", "dashboard.read"])),
    db: Session = Depends(get_db)
):
    """
    Lightweight polling endpoint to alert admins of active critical health issues
    and recent error logs immediately.
    """
    health = check_system_health(db)
    critical_alerts = [a for a in health.health_alerts if a.severity == "critical"]
    warning_alerts = [a for a in health.health_alerts if a.severity == "warning"]
    critical_errors = [e for e in health.error_logs if e.level in ("CRITICAL", "ERROR")]

    return {
        "success": True,
        "overall_status": health.overall_status,
        "critical_alerts": critical_alerts,
        "warning_alerts": warning_alerts,
        "critical_errors": critical_errors,
        "checked_at": health.checked_at
    }

@router.post("/simulate-critical-error")
def simulate_critical_health_error(
    payload: Optional[dict] = Body(default=None),
    admin = Depends(require_permission("system.health")),
    db: Session = Depends(get_db)
):
    """
    Simulates a critical error or service failure on the backend
    to trigger live toast notifications for testing and verification.
    """
    source = (payload or {}).get("source", "PostgreSQL Database Cluster")
    message = (payload or {}).get(
        "message",
        "Falha Crítica: Conexão interrompida com o pool primário de leitura/escrita do banco de dados (Timeout > 5000ms)."
    )
    level = (payload or {}).get("level", "CRITICAL")
    details = (payload or {}).get("details", {
        "simulation": True,
        "error_code": "DB_CONN_TIMEOUT_FATAL",
        "affected_pool": "primary_writer"
    })

    logged = record_system_error(
        source=source,
        message=message,
        level=level,
        details=details
    )

    return {
        "success": True,
        "message": "Erro crítico simulado registrado no monitoramento do sistema.",
        "data": logged
    }

@router.post("/test-all")
def test_all_admin_system_providers(
    admin = Depends(require_permission("system.health")),
    db: Session = Depends(get_db)
):
    result = test_all_providers(db)
    return {
        "success": True,
        "data": result
    }

@router.post("/test/{provider_id}")
def test_admin_system_provider(
    provider_id: str,
    admin = Depends(require_permission("system.health")),
    db: Session = Depends(get_db)
):
    result = test_provider_connection(provider_id, db)
    return {
        "success": True,
        "data": result
    }

