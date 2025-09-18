use borsh::{BorshDeserialize,BorshSerialize};
use solana_program::{
    account_info::{next_account_info, AccountInfo}, entrypoint::{ ProgramResult}, msg, pubkey::Pubkey,
    entrypoint
};

#[derive(BorshDeserialize,BorshSerialize,Debug)]
pub struct OnChainData {
    name:String,
} 

#[derive(BorshDeserialize,BorshSerialize)]
pub enum DataOperation {
    CHANGE(String),
    CONCAT(String)
}

entrypoint!(process_instruction);

pub fn process_instruction(
    _program_address: &Pubkey,
    accounts: &[AccountInfo],
    instructions:&[u8]
)->ProgramResult{
    // Get the first Account 
   let account_iter = &mut accounts.iter();

   let data_account = next_account_info(account_iter)?;

    // Get the account data 
    let mut my_data = OnChainData::try_from_slice(&data_account.data.borrow())?;

    msg!("My data is {:?}",my_data);

    // Get the instructions 
    let IX = DataOperation::try_from_slice(instructions)?;

    match IX{
       DataOperation::CHANGE(data)=>{
            my_data.name = data;
       },
       DataOperation::CONCAT(data)=>{
        // my_data.name = my_data.name.clone()+&data;
        my_data.name = format!("{}{}",my_data.name,data);
       }
    }

    // Convert back the data into the strings 
    my_data.serialize(&mut *data_account.data.borrow_mut())?;

    msg!("Name has been updated ");

    Ok(())
}
