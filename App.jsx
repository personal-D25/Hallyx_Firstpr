import React ,{useState,useRef,useEffect} from "react";

const Test=() =>{
  
  const [num,setnum]=useState("");

  const inputref=useRef();

  console.log("getting render");

    useEffect(() => {
    inputref.current = num; // after every render, update previous value
  }, [num]); // after rendering only the use effect  runs and the main thing is run only when it chnages it state like the number is new 


  const display=() =>{
    console.log(inputref.current)
    
  };
   

  return(
    <div>
      <h1> input</h1>
      <input  ref = {inputref}
      type="text"
      value={num}
      onChange={(event) => setnum(event.target.value)}
      
      />
      <p> the value is  {num}</p>
      <p> the second value is{inputref.current} </p>
      <button onClick={display} >add</button>

    </div>
   
  );

};

export default Test;