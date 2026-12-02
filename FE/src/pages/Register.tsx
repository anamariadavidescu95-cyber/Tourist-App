import * as React from 'react';
import registerUser from '../services/userService';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputLabel from '@mui/material/InputLabel';
import InputAdornment from '@mui/material/InputAdornment';
import FormControl from '@mui/material/FormControl';
import { useId, useState } from 'react';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import './styles/Register.css';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const outlinedPasswordId = useId();
  const outlineUsernameId = useId();
  const outlineFirstNameId = useId();
  const outlineLastNameId = useId();
  const outlineEmailId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleClickShowPassword = () => setShowPassword((show) => !show);
   const handleMouseDownPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const handleMouseUpPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const handleRegister = () => {
    registerUser({ 
      firstName, 
      lastName, 
      username, 
      email, 
      password 
    })
      .then((user: any) => {
        console.log('User registered successfully:', user);
        // Redirect to login page or home page after successful registration
        navigate('/login');
      })
      .catch((error: any) => {
        console.error('Error registering user:', error);
        // Handle error (e.g., show an error message to the user)
      });     
    // Handle registration logic here
    console.log('Registering user:', { firstName, lastName, username, email, password });
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', mt: { xs: 4, md: 10 }, mb: 4, px: 2}}>

      <div style={{marginBottom: '20px'}}>Create an account</div>
      
        <FormControl sx={{ m: 1, width: '100%', maxWidth: '25ch' }} variant="outlined">
        <InputLabel 
            required 
            htmlFor={`${outlineFirstNameId}-input`}
        >
            Fist Name
        </InputLabel>
            <OutlinedInput
            id={`${outlineFirstNameId}-input`}
            label="First Name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </FormControl>
        <FormControl sx={{ m: 1, width: '100%', maxWidth: '25ch' }} variant="outlined">
        <InputLabel 
            required 
            htmlFor={`${outlineLastNameId}-input`}
        >
            Last Name
        </InputLabel>
            <OutlinedInput
            id={`${outlineLastNameId}-input`}
            label="Last Name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </FormControl>
        <FormControl sx={{ m: 1, width: '100%', maxWidth: '25ch' }} variant="outlined">
        <InputLabel 
            htmlFor={`${outlineUsernameId}-input`}
        >
            Username
        </InputLabel>
            <OutlinedInput
            id={`${outlineUsernameId}-input`}
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </FormControl>
        <FormControl sx={{ m: 1, width: '100%', maxWidth: '25ch' }} variant="outlined">
        <InputLabel 
            required 
            htmlFor={`${outlineUsernameId}-input`}
        >
            Email
        </InputLabel>
            <OutlinedInput
            id={`${outlineEmailId}-input`}
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormControl>
        
        <div>
        <FormControl sx={{ m: 1, width: '100%', maxWidth: '25ch' }} variant="outlined">
        <InputLabel 
            required 
            htmlFor={`${outlinedPasswordId}-input`}
        >
            Password
        </InputLabel>
          <OutlinedInput
            id={`${outlinedPasswordId}-input`}
            type={showPassword ? 'text' : 'password'}
            endAdornment={
              <InputAdornment position="end">
                <IconButton
                  aria-label={
                    showPassword ? 'hide the password' : 'display the password'
                  }
                  onClick={handleClickShowPassword}
                  onMouseDown={handleMouseDownPassword}
                  onMouseUp={handleMouseUpPassword}
                  edge="end"
                >
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            }
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          
        </FormControl>
      </div>
      <Stack className="buttonContainer" spacing={{ xs: 4, sm: 12 }} direction="row-reverse" sx={{ mt: { xs: 4, md: 10 } }}>
        <Button 
          variant="contained" 
          onClick={handleRegister}
          className="registerButton"
        >
          Register
        </Button>
        <Button 
          variant="text" 
          onClick={() => {navigate("/")}}
          className="backButton"
        >
          Back
        </Button>
      </Stack>
    </Box>
  );
}