import Button from '@mui/material/Button';
import "./styles/Header.css";
import { isAuthenticated, logout } from "../services/auth";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

export default function Header() {
    const navigate = useNavigate();
    const [loggedIn, setLoggedIn] = useState(isAuthenticated());

    useEffect(() => {
        setLoggedIn(isAuthenticated());
    }, []);
    console.log("Logged in:", loggedIn);

    const handleLogout = () => {
        logout();
        setLoggedIn(false);
        navigate("/login");
    };
    return (
        <>
        <header>
            <nav className="navbar">
                <ul>
                    <li><a href="/">Home</a></li>
                    <li><a href="/calendar">Calendar</a></li>
                    <li><a href="/about">About us</a></li>
                    <li><a href="/contact">Contact</a></li>
                </ul>
            </nav>
            <div className="authButtons">
                {loggedIn ? (
                    <Button onClick={handleLogout}>Logout</Button>
                ) : (
                    <>
                        <Button onClick={() => {navigate("/login")}}>Login</Button>
                        <Button onClick={() => {navigate("/register")}}>Register</Button>
                    </>
                )}
            </div>
        </header>
        </>
        
    )
}